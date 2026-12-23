/**
 * Returns true only after React has hydrated this DOM node's className.
 *
 * Root-level scroll effects can run while a nested Suspense boundary is still
 * streaming/hydrating. Mutating classList on those not-yet-hydrated nodes makes
 * the server HTML differ from the client's expected props and triggers a
 * hydration mismatch. React stores the element's props on the DOM node once it
 * hydrates (e.g. `__reactProps$...`), so comparing `element.className` with
 * that stored prop tells us it is safe to mutate.
 */
export function isHydratedElement(element: HTMLElement): boolean {
  const propKey = Object.keys(element).find((key) =>
    key.startsWith("__reactProps$")
  );
  if (!propKey) return false;

  const props = (element as unknown as Record<string, unknown>)[propKey];
  if (!props || typeof props !== "object") return false;

  const className = (props as { className?: unknown }).className;
  if (typeof className !== "string") return true;

  return element.className === className;
}
