import { property } from 'lit/decorators.js';
import '../icon/index.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls, tagName } from '../../registry.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';

export type AlertVariant = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Default Iconify icon per variant. */
const DEFAULT_ICONS: Record<AlertVariant, string> = {
  neutral: 'lucide:info',
  info: 'lucide:info',
  success: 'lucide:circle-check',
  warning: 'lucide:triangle-alert',
  danger: 'lucide:octagon-alert',
};

/**
 * @summary Shows a short message inline, such as a warning or a success.
 * @customElement l-alert
 *
 * @event hide - Emitted when a dismissible alert is about to close. Cancelable — call `event.preventDefault()` to keep it open.
 * @event after-hide - Emitted once the dismiss animation is over and the alert is `hidden`. Not cancelable.
 *
 * @cssproperty [--gap=0.75rem] - Gap between the icon, content, and close button.
 * @cssproperty [--padding=1rem] - Inner padding, on every side: one length with its unit (`0px`, not `0`).
 * @cssproperty [--border-radius=8px] - Corner radius.
 *
 * @cssClass .l-alert-icon - The leading icon, an `<l-icon>` colored by variant (auto-injected).
 * @cssClass .l-alert-title - Optional bold heading placed above the body content. Use a real heading element (e.g. `<h3 class="l-alert-title">`) when the alert is a section callout so it is reachable by heading navigation.
 *
 * @example
 * ```html
 * <l-alert variant="warning" dismissible>
 *   <span class="l-alert-title">Heads up</span>
 *   This action cannot be undone.
 * </l-alert>
 * ```
 */
export class Alert extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** Semantic variant. Without it, or with an unknown one, the alert is neutral. */
  @property({ reflect: true })
  variant?: AlertVariant;

  /** Iconify icon name (e.g. `lucide:bell`) overriding the variant's default icon. */
  @property()
  icon?: string;

  /** Hide the leading icon entirely. */
  @property({ attribute: 'without-icon', type: Boolean, reflect: true })
  withoutIcon = false;

  /** Show a close button. A click on it sets `hidden` on the alert; set `hidden` to `false` to show it again. */
  @property({ type: Boolean, reflect: true })
  dismissible = false;

  private _localize = new LocalizeController(this);
  /** Ends the dismissal in progress; unset when there is none. */
  private _finishDismiss?: () => void;
  // The icon and the close button are added next to the consumer's nodes, which
  // are never moved: a framework keeps references to them. A framework that
  // rewrites the text (`textContent = …`) wipes ours, so put them back.
  private _observer = new MutationObserver(() => this._sync());

  constructor() {
    super();
    // On the host, not on the button: the button of a cloned alert has no
    // listener of its own.
    this.addEventListener('click', this._onClick);
  }

  override connectedCallback() {
    super.connectedCallback();
    this._sync();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._observer.disconnect();
    // Moved or removed mid-animation: `transitionend` will not come.
    this._finishDismiss?.();
  }

  override updated() {
    this._sync();
  }

  /** Idempotently reconcile the injected icon and close button. */
  private _sync() {
    // Pause the observer so our own insertions below don't re-trigger it.
    this._observer.disconnect();
    this._syncIcon();
    this._syncClose();
    if (this.isConnected) this._observer.observe(this, { childList: true });
  }

  private _iconName(): string | null {
    if (this.withoutIcon) return null;
    if (this.icon) return this.icon;
    return DEFAULT_ICONS[this.variant ?? 'neutral'] ?? DEFAULT_ICONS.neutral;
  }

  private _syncIcon() {
    const iconClass = cls('alert-icon');
    let iconEl = this.querySelector<HTMLElement>(`:scope > .${iconClass}`);
    const name = this._iconName();

    if (!name) {
      iconEl?.remove();
      return;
    }

    if (!iconEl) {
      iconEl = document.createElement(tagName('icon'));
      iconEl.className = iconClass;
      iconEl.setAttribute('aria-hidden', 'true');
      // Last: Vue hydrates server-rendered nodes by position.
      this.append(iconEl);
    }

    if (iconEl.getAttribute('name') !== name) iconEl.setAttribute('name', name);
  }

  private _syncClose() {
    const closeClass = cls('close');
    let btn = this.querySelector<HTMLButtonElement>(`:scope > .${closeClass}[data-alert-close]`);

    if (!this.dismissible) {
      btn?.remove();
      return;
    }

    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = closeClass;
      btn.dataset.appearance = 'ring';
      btn.dataset.alertClose = '';
      this.append(btn);
    }

    btn.setAttribute('aria-label', this._localize.term('close'));
  }

  private _onClick = (event: MouseEvent) => {
    const btn = (event.target as Element).closest('[data-alert-close]');
    // An alert nested in this one handles its own button.
    if (btn?.parentElement === this) this._dismiss();
  };

  private _dismiss() {
    // Ignore repeat activations (fast double-click / double AT activation) once
    // a dismissal is already animating out, or over: the button of a hidden
    // alert keeps the focus until the browser next renders.
    if (this._finishDismiss || this.hidden) return;
    if (!this.dispatchEvent(new HideEvent())) return;
    // A `hide` listener may have removed the alert itself; don't animate a
    // node that is no longer in the document.
    if (this.isConnected) this._animateOut();
  }

  private _animateOut() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onEnd = (e: TransitionEvent) => {
      if (e.target === this) finish();
    };
    const finish = () => {
      this._finishDismiss = undefined;
      this.removeEventListener('transitionend', onEnd);
      clearTimeout(timer);
      // Hidden, not removed: the node belongs to whoever wrote it.
      this.hidden = true;
      this.removeAttribute('data-dismissing');
      this.dispatchEvent(new AfterHideEvent());
    };

    this._finishDismiss = finish;
    this.setAttribute('data-dismissing', '');

    const duration = parseFloat(getComputedStyle(this).transitionDuration) * 1000;
    if (!duration) {
      finish();
      return;
    }

    this.addEventListener('transitionend', onEnd);
    // Fallback: hidden Preview tabs never fire `transitionend`.
    timer = setTimeout(finish, duration + 50);
  }
}
