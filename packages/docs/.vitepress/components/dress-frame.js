/**
 * Dresses the document of a `srcdoc` frame like the page around it: its style
 * sheets, its color scheme and theme (followed as the reader changes them), and
 * the script of the element shown.
 *
 * @param {Document} doc The document of the frame, once loaded.
 * @param {string} element The element to load, without its prefix: `popover`.
 * @returns {() => void} Stops following the page.
 */
export function dressFrame(doc, element) {
  // `~=`: the built site writes `rel="preload stylesheet"`.
  for (const sheet of document.querySelectorAll('style, link[rel~="stylesheet"]')) {
    doc.head.append(sheet.cloneNode(true));
  }
  const script = doc.createElement('script');
  script.type = 'module';
  script.src = `/luxen-cdn/elements/${element}/index.js`;
  doc.head.append(script);
  const paint = () => {
    const { className, dataset } = document.documentElement;
    doc.documentElement.className = className;
    if (dataset.theme) doc.documentElement.dataset.theme = dataset.theme;
    else delete doc.documentElement.dataset.theme;
  };
  paint();
  const observer = new MutationObserver(paint);
  observer.observe(document.documentElement, { attributeFilter: ['class', 'data-theme'] });
  return () => observer.disconnect();
}
