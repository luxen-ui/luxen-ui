/**
 * Set an attribute the page may write itself: the page's value always wins.
 * `previous` is the value this function returned last time, which tells its own
 * value from one the page wrote. Returns the value it holds now, `null` when
 * the attribute is the page's or was removed.
 */
export function syncDefaultAttribute(
  element: Element,
  name: string,
  previous: string | null,
  value: string | null,
): string | null {
  const current = element.getAttribute(name);
  if (current !== null && current !== previous) return null;
  if (value === null) element.removeAttribute(name);
  else if (current !== value) element.setAttribute(name, value);
  return value;
}
