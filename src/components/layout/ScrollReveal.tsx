
"use client";

import { useEffect, useSyncExternalStore } from "react";
import { isHydratedElement } from "@/lib/hydration";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

const REVEAL_SELECTOR =
  "main section:not([data-no-reveal]), main article:not([data-no-reveal]), main [data-reveal]";

export default function ScrollReveal({
  children,
}: {
  children: React.ReactNode;
}) {
  // Wait until React has finished hydrating before touching the DOM.
  // Mutating classes during the first effect can race with streamed
  // server components and produce a hydration mismatch.
  const hydrated = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  useEffect(() => {
    if (!hydrated) return;

    const processed = new WeakSet<HTMLElement>();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const observerRef: { current: IntersectionObserver | null } = {
      current: null,
    };

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.classList.add("is-revealed");
                  observerRef.current?.unobserve(entry.target);
                }
              });
            },
            {
              // Reveal as soon as any part of the element enters the viewport.
              // A percentage threshold hides very tall sections (for example a
              // supplier catalogue with hundreds of products) because the visible
              // portion can never reach that percentage of their total height.
              threshold: 0,
              rootMargin: "0px 0px -35px 0px",
            }
          )
        : null;
    observerRef.current = observer;

    // Never mutate classList on an element until React has hydrated its props.
    // Suspense-streamed pages (e.g. /suppliers?search=...) hydrate after this
    // root layout effect, so touching them early causes hydration mismatches.
    const applyToHydratedElements = () => {
      let foundUnhydrated = false;
      document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((element) => {
        if (processed.has(element)) return;
        if (!isHydratedElement(element)) {
          foundUnhydrated = true;
          return;
        }

        processed.add(element);
        if (reduceMotion || !observer) {
          element.classList.add("is-revealed");
        } else {
          element.classList.add("scroll-reveal");
          observer.observe(element);
        }
      });
      return foundUnhydrated;
    };

    let frameId = 0;
    let idleFrames = 0;
    let active = true;
    const deadline = performance.now() + 10000;

    const tick = () => {
      if (!active || performance.now() > deadline) return;
      const foundUnhydrated = applyToHydratedElements();
      idleFrames = foundUnhydrated ? 0 : idleFrames + 1;

      if (
        !foundUnhydrated &&
        idleFrames > 30 &&
        document.readyState === "complete"
      ) {
        return;
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    // Restart briefly when streamed Suspense content is inserted into the DOM.
    const mutations = new MutationObserver(() => {
      if (!active || performance.now() > deadline) return;
      cancelAnimationFrame(frameId);
      idleFrames = 0;
      frameId = requestAnimationFrame(tick);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      active = false;
      cancelAnimationFrame(frameId);
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [hydrated]);

  return <>{children}</>;
}
