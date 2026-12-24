// Defines <iconify-icon> as a side effect, and gives us the storage lookups the
// loading state and the unresolved-name warning below need.
import {
  addCollection as registerCollection,
  addIcon as registerIcon,
  getIcon,
  loadIcon,
} from 'iconify-icon';
import type { PropertyValues } from 'lit';
import { html, nothing, unsafeCSS } from 'lit';
import { property, state } from 'lit/decorators.js';
import { keyed } from 'lit/directives/keyed.js';
import { toggleState } from '../../shared/custom-states.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './icon.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

/**
 * How to ask each icon on the page that has no data yet to look again: a set
 * registered after it mounted may hold it.
 */
const unresolved = new Set<() => void>();

const retryUnresolved = () => {
  for (const retry of [...unresolved]) retry();
};

/**
 * Registers an icon set, and draws the icons of the page that were waiting for
 * it.
 *
 * Icon storage lives in the `iconify-icon` module, and every copy of that
 * module has its own. `@iconify/vue`, `@iconify/react` and friends each bundle
 * a separate one, so a set registered through them is invisible here. This one
 * writes to the *same instance* the element reads from, whatever the package
 * manager did with two `iconify-icon` ranges:
 *
 * ```js
 * import { addCollection } from 'luxen-ui/icon';
 * addCollection(myIconSet);
 * ```
 *
 * The CDN build exports it from `cdn/elements/icon/index.js` too. Only the
 * all-in-one `standalone.js` does not: there, assign `window.IconifyPreload`
 * before the script tag, as it is read once, when the module loads.
 */
export const addCollection: typeof registerCollection = (...args) => {
  const added = registerCollection(...args);
  retryUnresolved();
  return added;
};

/** Registers one icon. Same storage and same redraw as `addCollection()`. */
export const addIcon: typeof registerIcon = (...args) => {
  const added = registerIcon(...args);
  retryUnresolved();
  return added;
};

export { setCustomIconLoader } from 'iconify-icon';

/**
 * Names already reported, so a collection that is missing on a table of 200
 * rows costs one line and not two hundred.
 */
const warnedNames = new Set<string>();

/**
 * `iconify-icon` parses a name holding a `{` as JSON icon data and writes its
 * body as HTML, so a name taken from user data could run a script. Only strings
 * pass: a binding may hand over an array, which turns into that JSON once it is
 * written as an attribute.
 */
const isIconName = (name: unknown): name is string =>
  typeof name === 'string' && !name.includes('{');

/**
 * @summary Renders an icon from any Iconify icon set.
 *
 * Decorative by default. Set `label` for meaningful icons.
 * @customElement l-icon
 *
 * @cssproperty --color - The color of the icon. Defaults to `currentColor`.
 *
 * @cssstate loading - The icon data has not arrived yet: the icon holds a 1em square until the glyph paints. Dropped once it paints, or when the name cannot be resolved.
 */
export class Icon extends LuxenElement {
  static override styles = [hostStyles, styles];

  /** The icon name in Iconify format (e.g. `mdi:home`, `lucide:check`). */
  @property()
  name = '';

  /** Accessible label. When set, the icon becomes meaningful (`role="img"` + `aria-label`). When absent, the icon is decorative. */
  @property()
  label?: string;

  /** No icon goes by this name: nothing is drawn. */
  @state()
  private _missing = false;

  /** Changes when `iconify-icon` has to be replaced, see `_retry`. */
  @state()
  private _attempt = 0;

  /** No data for this name yet: a set registered later may hold it. */
  private _waiting = false;

  private _internals = this.attachInternals();

  private _setWaiting(waiting: boolean) {
    this._waiting = waiting;
    if (waiting && this.isConnected) unresolved.add(this._retry);
    else unresolved.delete(this._retry);
  }

  /**
   * Draws the icon if a set registered since holds it. `iconify-icon` looks at
   * the storage once, then only listens to its request, which may hang for many
   * seconds: a new one takes its place and reads the data at once.
   */
  private _retry = () => {
    const { name } = this;
    if (!isIconName(name) || !getIcon(name)) return;
    this._setWaiting(false);
    this._missing = false;
    this._attempt++;
    // The new `iconify-icon` paints on a timer it sets when created. This one
    // comes right after, so the room is held until the glyph is there.
    toggleState(this._internals, 'loading', true);
    void this.updateComplete.then(() => setTimeout(() => this._endLoading(name)));
  };

  private _endLoading(name: string) {
    if (this.name === name) toggleState(this._internals, 'loading', false);
  }

  /**
   * Holds the glyph's room while its data loads (`:state(loading)` in
   * icon.shadow.css): `iconify-icon` renders nothing until then, and the icon would
   * push its neighbours aside when the glyph appears.
   *
   * A name that cannot be resolved is otherwise silent: the API answers a
   * well-formed "not found", so there is no console error and no failed
   * request to notice, only an empty box. Say it once per name.
   *
   * `loadIcon()` resolves from storage when the icon is already there and
   * otherwise joins the request the element itself makes, so this costs no
   * extra network. It settles after `iconify-icon` has painted: both listen
   * to the same request, and the promise resolves on a microtask after it.
   */
  private _load(name: string) {
    // Icon data when it is in storage, `null` when Iconify already knows the
    // name is missing, `undefined` when it has not been asked yet. Only the
    // last one is worth room: a known-missing icon would hold it for a tick
    // and collapse.
    const data = name && isIconName(name) ? getIcon(name) : null;
    toggleState(this._internals, 'loading', data === undefined);
    this._missing = false;
    this._setWaiting(!!name && !data);
    if (!name || data) return;
    if (data === null) {
      this._giveUp(name);
      return;
    }

    loadIcon(name)
      .then(
        () => {
          if (this.name === name) this._setWaiting(false);
        },
        () => this._giveUp(name),
      )
      .finally(() => this._endLoading(name));
  }

  private _giveUp(name: string) {
    if (this.name === name) this._missing = true;
    if (warnedNames.has(name)) return;
    warnedNames.add(name);
    // eslint-disable-next-line no-console
    console.warn(
      `<${this.localName}>: icon "${name}" could not be loaded. Check its name, and that the page ` +
        `can reach the icon server. An icon of your own must be registered with the ` +
        `addCollection() exported by this package — the one from a framework binding writes to ` +
        `a different store.`,
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    if (!this._waiting) return;
    unresolved.add(this._retry);
    // A set registered while the icon was out of the page may hold it.
    this._retry();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    unresolved.delete(this._retry);
  }

  // Before the first render, so the room is held from the first paint.
  override willUpdate(changedProperties: PropertyValues<this>) {
    if (changedProperties.has('name')) this._load(this.name);
  }

  override updated(changedProperties: PropertyValues<this>) {
    if (changedProperties.has('label')) {
      if (this.label) {
        this.setAttribute('role', 'img');
        this.setAttribute('aria-label', this.label);
      } else {
        this.removeAttribute('role');
        this.removeAttribute('aria-label');
      }
    }
  }

  override render(): unknown {
    // `iconify-icon` keeps its last glyph when its new name is empty or unknown:
    // take it out, or the icon would show something its name no longer says.
    if (!this.name || this._missing) return nothing;

    // `noobserver`: by default `iconify-icon` drops its glyph while it is off
    // screen. Its box falls to 0px, so the page grows as it scrolls, and only
    // the icons on screen are printed.
    return keyed(
      this._attempt,
      html`
        <iconify-icon
          icon=${this.name}
          noobserver
          aria-hidden="true"
        ></iconify-icon>
      `,
    );
  }
}
