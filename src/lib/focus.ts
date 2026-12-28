/** Skips what is gone or hidden by now, because focus does not move there. */
function focusFirst(candidates: (HTMLElement | null | undefined)[]) {
  for (const element of candidates) {
    if (!element?.isConnected) continue;
    // Headings take focus only when asked to, and never with the Tab key.
    if (/^H\d$/.test(element.tagName)) element.tabIndex = -1;
    element.focus();
    if (document.activeElement === element) return;
  }
}

/**
 * A ref for controls that disappear once they have done their job. The browser
 * would drop keyboard focus to the top of the page. This moves it to what is
 * closest: the same form, the next item in the list, or the heading.
 */
export function passFocusOn(element: HTMLElement | null) {
  if (!element) return;
  return () => {
    if (!element.contains(document.activeElement)) return;
    // Collected now, while the element still has its place in the page.
    const item = element.closest("li");
    const candidates = [
      element.closest("form")?.querySelector<HTMLElement>("[type=submit]"),
      ...[item?.nextElementSibling, item?.previousElementSibling].map(
        (neighbor) => neighbor?.querySelector<HTMLElement>("a[href], button"),
      ),
      element.closest("section")?.querySelector<HTMLElement>("h2"),
      document.querySelector<HTMLElement>("main h1"),
    ];
    // React removes the element right after this.
    queueMicrotask(() => {
      if (document.activeElement === document.body) focusFirst(candidates);
    });
  };
}

/**
 * A ref for a control that replaces the one just used. It does not scroll, so
 * that the camera picture stays where it is.
 */
export function takeLostFocus(element: HTMLElement | null) {
  if (element && document.activeElement === document.body) {
    element.focus({ preventScroll: true });
  }
}
