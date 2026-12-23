
"use client";

import { useEffect } from "react";
import { isHydratedElement } from "@/lib/hydration";

export default function ScrollAnimation() {
  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    const processed = new WeakSet<Element>();

    const apply = () => {
      const sections = document.querySelectorAll(
        ".page-scroll > .hero, .page-scroll > .scroll-section"
      );
      if (!sections.length) return false;

      if (!observer) {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("scroll-reveal", "is-revealed", "active");
                // Reveal once — never remove the classes again, otherwise the
                // section re-enters its hidden state on every threshold crossing
                // and the long fade/slide transition restarts, causing vibration.
                observer?.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12 }
        );
      }

      let foundUnhydrated = false;
      sections.forEach((section) => {
        if (processed.has(section)) return;
        if (!isHydratedElement(section as HTMLElement)) {
          foundUnhydrated = true;
          return;
        }
        processed.add(section);
        section.classList.add("scroll-reveal");
        observer?.observe(section);
      });
      return foundUnhydrated;
    };

    let frameId = 0;
    let idleFrames = 0;
    let active = true;
    const deadline = performance.now() + 10000;

    const tick = () => {
      if (!active || performance.now() > deadline) return;
      const foundUnhydrated = apply();
      idleFrames = foundUnhydrated ? 0 : idleFrames + 1;
      if (!foundUnhydrated && idleFrames > 30 && document.readyState === "complete") return;
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      active = false;
      cancelAnimationFrame(frameId);
      observer?.disconnect();
    };
  }, []);

  return null;
}
