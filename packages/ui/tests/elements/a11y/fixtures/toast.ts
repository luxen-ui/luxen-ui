import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-toast is a live-region container (role="log", aria-live="polite"); items are
// created imperatively via `.toast(options)`. Scan after a toast is shown so the
// alert/status item is in the a11y tree.
type ToastContainer = HTMLElement & {
  toast: (opts: Record<string, unknown>) => HTMLElement;
  updateComplete?: Promise<unknown>;
};

export default defineA11yFixture({
  name: 'toast',
  states: {
    shown: {
      html: `<l-toast placement="top-end" style="--show-duration: 0ms; --hide-duration: 0ms"></l-toast>`,
      setup: async (host) => {
        const container = host.querySelector<ToastContainer>('l-toast')!;
        container.toast({ heading: 'Saved', text: 'Your changes were saved.', duration: 0 });
        await container.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
        await container.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
      },
    },
    // Each variant tints the text and the close button over its own soft fill.
    variants: {
      html: `<l-toast placement="top-end" style="--show-duration: 0ms; --hide-duration: 0ms"></l-toast>`,
      setup: async (host) => {
        const container = host.querySelector<ToastContainer>('l-toast')!;
        for (const variant of ['info', 'success', 'warning', 'danger']) {
          container.toast({
            heading: variant,
            text: 'Your changes were saved.',
            variant,
            duration: 0,
          });
        }
        await container.updateComplete;
        await new Promise((r) => setTimeout(r, 0));
        await container.updateComplete;
        // Each new toast slides the others down. Until they stop, "warning" covers
        // "danger", and axe cannot measure the text under it.
        const slides = [...container.children].flatMap((toast) => toast.getAnimations());
        await Promise.all(slides.map((slide) => slide.finished));
      },
    },
  },
});
