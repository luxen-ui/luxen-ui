// The quick nav of an element page (`.doc-quicknav`, written by
// plugins/doc-quicknav.js): three links to the page's sections, stuck under
// the header.
//
// - The link of the section in view is marked `aria-current="location"`;
//   none while the title band is still in view.
// - A click scrolls smoothly, whatever the distance: a far section is first
//   jumped close to, then the last stretch glides in, so a long page never
//   means a long ride. With reduced motion, it jumps.
// - The outline column starts level with the nav: the height of the band and
//   the nav is published as `--doc-intro-offset`.

/** Past this, the scroll jumps most of the way before it glides. */
const GLIDE = 1.25; // viewport heights

export function setupDocQuicknav() {
  const nav = document.querySelector('.vp-doc .doc-quicknav');
  if (!nav) return () => {};

  const root = document.documentElement;
  const intro = nav.previousElementSibling;
  const links = [...nav.querySelectorAll('a[data-section]')];
  const targets = links.map((link) =>
    document.getElementById(decodeURIComponent(link.hash.slice(1))),
  );
  // Where a heading lands, as the browser would put it: under the header and
  // the nav (scroll-padding-top on <html>, _base.css), plus its own
  // scroll-margin.
  const offset = (target) =>
    (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) +
    (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);

  // No section is current while the reader is still in the band above them.
  function update() {
    let current = -1;
    targets.forEach((target, index) => {
      if (target && target.getBoundingClientRect().top - offset(target) <= 8) current = index;
    });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 2) {
      current = targets.length - 1;
    }
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function scrollToTarget(target) {
    const top = target.getBoundingClientRect().top + window.scrollY - offset(target);
    const distance = top - window.scrollY;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.scrollTo({ top, behavior: 'instant' });
      return;
    }
    const glide = window.innerHeight * GLIDE;
    if (Math.abs(distance) > glide) {
      window.scrollTo({ top: top - Math.sign(distance) * glide, behavior: 'instant' });
    }
    window.scrollTo({ top, behavior: 'smooth' });
  }

  function onClick(event) {
    const link = event.target.closest('a[data-section]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = targets[links.indexOf(link)];
    if (!target) return;
    event.preventDefault();
    history.replaceState(history.state, '', link.hash);
    scrollToTarget(target);
    // Move the starting point of Tab to the section, as a plain anchor would.
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }

  const measure = () =>
    root.style.setProperty('--doc-intro-offset', `${intro.offsetHeight + nav.offsetHeight}px`);
  const resizeObserver = new ResizeObserver(measure);
  resizeObserver.observe(intro);

  nav.addEventListener('click', onClick);
  window.addEventListener('scroll', update, { passive: true });
  update();

  return () => {
    resizeObserver.disconnect();
    nav.removeEventListener('click', onClick);
    window.removeEventListener('scroll', update);
    root.style.removeProperty('--doc-intro-offset');
  };
}
