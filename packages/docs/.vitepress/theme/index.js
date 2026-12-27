// Our own theme: VitePress compiles the markdown and routes the pages, the
// layout and every style are ours (Layout.vue, tailwind.css). Nothing extends
// VitePress's default theme.
import './tailwind.css';
// Showcase themes reach the previews only: see plugins/theme-scope.js.
import 'virtual:luxen-theme-scope.css';
import 'iconify-icon';
import Layout from './Layout.vue';

// The demos written in Vue live with the HTML examples of their element.
const components = import.meta.glob(['../components/**/*.vue', '../examples/**/*.vue'], {
  eager: true,
});

export default {
  Layout,
  enhanceApp({ app }) {
    Object.entries(components).forEach(([path, module]) => {
      const componentName = path
        .split('/')
        .pop()
        .replace(/\.\w+$/, '');
      app.component(componentName, module.default);
    });

    if (!import.meta.env.SSR) {
      // #region generated from elements.json by packages/ui/scripts/generate-element-lists.mjs
      void import('luxen-ui/alert');
      void import('luxen-ui/alert-dialog');
      void import('luxen-ui/avatar');
      void import('luxen-ui/badge');
      void import('luxen-ui/button-group');
      void import('luxen-ui/calendar');
      void import('luxen-ui/carousel');
      void import('luxen-ui/carousel-item');
      void import('luxen-ui/combobox');
      void import('luxen-ui/command');
      void import('luxen-ui/command-group');
      void import('luxen-ui/command-item');
      void import('luxen-ui/data-table');
      void import('luxen-ui/deferred-links');
      void import('luxen-ui/dialog');
      void import('luxen-ui/divider');
      void import('luxen-ui/drawer');
      void import('luxen-ui/dropdown');
      void import('luxen-ui/dropdown-group');
      void import('luxen-ui/dropdown-item');
      void import('luxen-ui/file-input');
      void import('luxen-ui/form-field');
      void import('luxen-ui/icon');
      void import('luxen-ui/input-group');
      void import('luxen-ui/kbd');
      void import('luxen-ui/number-input');
      void import('luxen-ui/otp-input');
      void import('luxen-ui/period-picker');
      void import('luxen-ui/popover');
      void import('luxen-ui/prose-editor');
      void import('luxen-ui/qr-code');
      void import('luxen-ui/rating');
      void import('luxen-ui/segmented-control');
      void import('luxen-ui/select');
      void import('luxen-ui/skeleton');
      void import('luxen-ui/slider');
      void import('luxen-ui/spinner');
      void import('luxen-ui/sticky-bar');
      void import('luxen-ui/stories');
      void import('luxen-ui/stories-viewer');
      void import('luxen-ui/story');
      void import('luxen-ui/tab-nav');
      void import('luxen-ui/tabs');
      void import('luxen-ui/tag');
      void import('luxen-ui/color-scheme-icon');
      void import('luxen-ui/toast');
      void import('luxen-ui/tooltip');
      void import('luxen-ui/tree');
      void import('luxen-ui/tree-item');
      void import('luxen-ui/tree-select');
      // #endregion generated

      void import('luxen-ui/toast').then(({ toast }) => {
        window.toast = toast;
      });

      // Interface sounds, opt-in (see SoundToggle.vue and foundations/sound.md).
      // `storageKey: ''` keeps the choice for the visit, like the color-scheme
      // demos. Plain links and buttons stay silent by default, so browsing the
      // docs makes no sound once it is on: only state changes speak.
      void import('luxen-ui/sound').then(({ sound }) => {
        sound.configure({ storageKey: '' });
      });

      wireColorSchemeDemos();
    }
  },
};

// The color-scheme examples switch the docs themselves, as they would
// switch a consumer's page. VitePress owns the site's mode, not
// `luxen-ui/color-scheme`, so the demos go through the header's button.
// Every write is guarded on the current value: `setAttribute` with an
// unchanged value still produces a mutation record, which would feed the
// observer below back into itself.
function wireColorSchemeDemos() {
  // A demo toggle: a pressed button holding the icon, in an example, not one of
  // the site's own dark-theme buttons, which VitePress drives.
  const isDemoToggle = (el) =>
    Boolean(el?.closest('.component-wrapper') && el.querySelector('l-color-scheme-icon'));

  const isDark = () => document.documentElement.classList.contains('dark');
  const switchSite = () => document.getElementById('site-dark-toggle')?.click();

  const syncDemos = () => {
    const dark = isDark();
    const scheme = dark ? 'dark' : 'light';
    for (const el of document.querySelectorAll('button[aria-pressed][aria-label]')) {
      if (!isDemoToggle(el)) continue;
      if (el.getAttribute('aria-pressed') !== String(dark)) {
        el.setAttribute('aria-pressed', String(dark));
      }
    }
    for (const el of document.querySelectorAll('l-dropdown-item[value="theme"]')) {
      if (el.checked !== dark) el.checked = dark;
    }
    for (const el of document.querySelectorAll('[data-color-scheme-readout]')) {
      if (el.textContent !== scheme) el.textContent = scheme;
    }
  };

  // The examples carry no inline handlers on purpose: they are inlined
  // verbatim into the generated agent skill, so they must be markup a
  // consumer can copy as-is. The interaction lives here instead, delegated
  // so it survives VitePress navigation.
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('button[aria-pressed][aria-label]');
    if (isDemoToggle(button)) switchSite();
  });
  document.addEventListener('select', (event) => {
    const item = event.item;
    if (item?.value === 'theme' && item.checked !== isDark()) switchSite();
  });

  // VitePress swaps content on client-side navigation, so watch the DOM
  // rather than guess when a demo exists. The class on <html> is the mode.
  syncDemos();
  const observer = new MutationObserver(syncDemos);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}
