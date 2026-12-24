import type { ReactiveController, ReactiveControllerHost } from 'lit';

type FormLabelsHost = ReactiveControllerHost & HTMLElement & { readonly formLabels: NodeList };

/** Elements whose text never reaches an accessible name. */
const SKIPPED = new Set(['SCRIPT', 'STYLE', 'TEMPLATE']);

/** Whether a node is, or holds, a `<label>`. */
const hasLabel = (node: Node) =>
  node instanceof Element && (node.localName === 'label' || !!node.querySelector('label'));

/**
 * One observer per tree (a document or a shadow root), shared by every
 * controller in it, so a page with many fields watches its tree once.
 */
const watchers = new WeakMap<
  Node,
  { observer: MutationObserver; controllers: Set<FormLabelsController> }
>();

/**
 * Reactive controller that reads the text of the `<label>` elements associated
 * with a form-associated host — a `<label for>`, a `<label>` wrapping it, or
 * the label an `l-form-field` points at it — and requests a host update when
 * that text changes.
 *
 * Those labels name the host, not the control rendered in its shadow root, so
 * the focused control is left unnamed unless the element copies the text onto
 * it (as `aria-label`). A string, rather than `ariaLabelledByElements`, keeps
 * the name visible to every tool that reads attributes (test locators, axe).
 *
 * A label may be added, pointed at the host or reworded at any time (a field
 * that wires its `for` after the host rendered, a framework re-render), so the
 * controller watches the host's tree. A `for` or `id` change, or a `<label>`
 * added or removed, makes every field of the tree read its labels again; any
 * other change (text, nodes, `hidden` or `aria-hidden` inside a label), only
 * the fields whose labels it touches.
 *
 * A stopgap until Reference Target is Baseline
 * (https://web-platform-dx.github.io/web-features-explorer/features/referencetarget/).
 * That standard lets a shadow root name its control as the target of a
 * `<label for>` aimed at the host (`attachShadow({ referenceTarget })`), so the
 * browser names the control with no copy. It was tried and set aside in
 * 2026-12, for these reasons:
 * - Only Chrome and Edge 152+ support it. Safari (WebKit standards-positions
 *   #356) and Firefox (https://bugzil.la/1952585) don't, so the copy is still
 *   needed there.
 * - It can't run beside this controller: once the target renders, the host's
 *   `ElementInternals.labels` is empty, so the copied `aria-label` freezes on
 *   the first text read and, winning over the label, goes stale when the label
 *   changes.
 * - It forwards references aimed at the host, not the host's own
 *   `aria-describedby`: the hint and error of an `l-form-field` stay
 *   unannounced either way.
 * - Playwright's `getByRole` and axe-core compute names without it, so the
 *   name it gives can't be tested or audited.
 * - A click on the label clicks the target, which opens the popup instead of
 *   focusing the field as a native `<select>` does.
 * Revisit once it is Baseline and those tools read it: give the shadow root a
 * `referenceTarget`, keep label clicks to focus, then delete this controller.
 *
 * ```ts
 * private _labels = new FormLabelsController(this);
 *
 * render() {
 *   return html`<button aria-label=${this.label || this._labels.text || nothing}>…</button>`;
 * }
 * ```
 */
export class FormLabelsController implements ReactiveController {
  private host: FormLabelsHost;
  private _text = '';
  private _labels: Element[] = [];
  private _root: Node | null = null;

  constructor(host: FormLabelsHost) {
    this.host = host;
    host.addController(this);
  }

  /** The labels' text, joined by a space; empty when no label names the host. */
  get text(): string {
    return this._text;
  }

  hostConnected() {
    this._root = this.host.getRootNode();
    let watcher = watchers.get(this._root);
    if (!watcher) {
      const controllers = new Set<FormLabelsController>();
      const observer = new MutationObserver((records) => {
        const all = records.some(
          (r) =>
            (r.type === 'attributes' && (r.attributeName === 'for' || r.attributeName === 'id')) ||
            [...r.addedNodes].some(hasLabel) ||
            [...r.removedNodes].some(hasLabel),
        );
        for (const controller of controllers) {
          if (all || controller._touchedBy(records)) controller._sync();
        }
      });
      observer.observe(this._root, {
        subtree: true,
        childList: true,
        characterData: true,
        // `hidden` and `aria-hidden` change which text of a label counts.
        attributeFilter: ['for', 'id', 'hidden', 'aria-hidden'],
      });
      watcher = { observer, controllers };
      watchers.set(this._root, watcher);
    }
    watcher.controllers.add(this);
    // Moved under another label while disconnected: render the new name.
    this._sync();
  }

  hostDisconnected() {
    const root = this._root;
    const watcher = root && watchers.get(root);
    if (!root || !watcher) return;
    watcher.controllers.delete(this);
    if (watcher.controllers.size > 0) return;
    watcher.observer.disconnect();
    watchers.delete(root);
  }

  /** Whether a mutation happened inside one of the host's labels. */
  private _touchedBy(records: MutationRecord[]): boolean {
    return records.some((r) => this._labels.some((label) => label.contains(r.target)));
  }

  private _sync() {
    this._labels = [...this.host.formLabels] as Element[];
    const text = this._labels
      .map((label) => this._labelText(label))
      .filter(Boolean)
      .join(' ');
    if (text === this._text) return;
    this._text = text;
    this.host.requestUpdate();
  }

  /**
   * A label's text as it reaches an accessible name: without the host's own
   * text (a `<label>` wrapping the host would otherwise hand it the text of
   * its options), nor text hidden from assistive technology.
   */
  private _labelText(label: Node): string {
    const walker = document.createTreeWalker(
      label,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      (node) =>
        node instanceof Element &&
        (node === this.host ||
          SKIPPED.has(node.tagName) ||
          node.hasAttribute('hidden') ||
          node.getAttribute('aria-hidden') === 'true')
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    );
    let text = '';
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue;
    }
    return text.replace(/\s+/g, ' ').trim();
  }
}
