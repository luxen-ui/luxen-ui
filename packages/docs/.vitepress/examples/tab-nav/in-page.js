// Docs-only: wraps a tab nav example in a small scrolling page for its
// preview, so the example files (and the Code blocks and skill built from
// them) hold the `<l-tab-nav>` alone. The sections are generated from the nav's
// links; `id` prefixes their ids, which must be unique on the docs page.

const SECTIONS = {
  en: {
    title: 'CSS anchor positioning',
    subtitle: 'Guide · 6 min read',
    overview: [
      'Anchor positioning places an element next to another one in CSS alone: no script measures their boxes.',
      'Tooltips, menus and the indicator of this tab nav all rely on it.',
    ],
    anchors: [
      'Name the reference element with <code>anchor-name</code>, such as <code>--trigger</code>.',
      'The positioned element picks it with <code>position-anchor</code>, or names it in each <code>anchor()</code> call.',
    ],
    positioning: [
      '<code>position-area</code> places the element in a 3 × 3 grid around its anchor: above, below, to one side.',
      'For finer control, <code>anchor()</code> reads one edge of the anchor inside an inset property.',
    ],
    fallbacks: [
      'When the element would overflow the screen, <code>position-try-fallbacks</code> lists other places to try, such as <code>flip-block</code>.',
      'The browser keeps the first one that fits.',
    ],
    transitions: [
      'Insets that use <code>anchor()</code> can be transitioned: when the anchor changes, the element slides to its new place.',
      'Scroll this guide and watch the indicator above.',
    ],
    accessibility: [
      'Anchoring is visual only: it tells assistive technology nothing about how two elements relate.',
      'Link a popover to its trigger in the markup, with <code>popovertarget</code> or <code>aria-describedby</code>.',
    ],
  },
  ar: {
    title: 'تموضع المرساة في CSS',
    subtitle: 'دليل · ٦ دقائق قراءة',
    overview: ['يضع تموضع المرساة عنصرًا بجوار عنصر آخر باستخدام CSS وحدها، من دون أي نص برمجي.'],
    anchors: [
      'سمِّ العنصر المرجعي عبر <code>anchor-name</code>، ثم اختره عبر <code>position-anchor</code>.',
    ],
    positioning: ['تضع <code>position-area</code> العنصر في شبكة من ٣ × ٣ حول مرساته.'],
    fallbacks: [
      'تسرد <code>position-try-fallbacks</code> أماكن أخرى إذا تجاوز العنصر حدود الشاشة.',
    ],
    transitions: ['يمكن تحريك قيم <code>anchor()</code>، فينزلق العنصر إلى مكانه الجديد.'],
    accessibility: ['التموضع بصري فقط، ولا يُخبر تقنيات المساعدة بأي علاقة بين العنصرين.'],
  },
};

/**
 * @param {string} nav The example's `<l-tab-nav>` markup.
 * @param {{ id: string, narrow?: boolean }} options
 */
export function inPage(nav, { id, narrow = false }) {
  const lang = /\blang="ar"/.test(nav) ? 'ar' : 'en';
  const text = SECTIONS[lang];
  const enclosed = /variant="enclosed"/.test(nav);
  const links = [...nav.matchAll(/href="#([\w-]+)"[^>]*>\s*([^<]+?)\s*<\/a>/g)];

  const sections = links
    .map(
      ([, slug, label]) => `
    <section id="${id}-${slug}" class="grid min-h-40 scroll-mt-14 content-start gap-2">
      <h3 class="text-base font-semibold text-primary">${label}</h3>
      ${(text[slug] ?? []).map((p) => `<p>${p}</p>`).join('\n      ')}
    </section>`,
    )
    .join('');

  return `
<div data-preview-page class="${narrow ? 'max-w-xs ' : ''}h-96 w-full overflow-y-auto rounded-lg border border-divider bg-surface"${lang === 'ar' ? ' dir="rtl" lang="ar"' : ''}>
  <header class="px-6 pt-6 pb-2">
    <h2 class="text-lg font-semibold text-primary">${text.title}</h2>
    <p class="text-sm text-secondary">${text.subtitle}</p>
  </header>
  <div class="sticky top-0 z-10 bg-surface ${enclosed ? 'px-6 py-2' : 'px-3'}">
    ${nav.replaceAll('href="#', `href="#${id}-`)}
  </div>
  <div class="grid gap-8 px-6 pt-6 pb-48 text-sm text-secondary">${sections}
  </div>
</div>`;
}
