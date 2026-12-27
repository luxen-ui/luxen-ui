import { html } from 'lit';
import type { TemplateResult } from 'lit';
import { richOptionLabel } from './rich-option.js';

/** A single option read from the `<datalist>` of `l-combobox` or `l-select`. */
export interface OptionItem {
  value: string;
  /** Plain text used for filtering, and shown in the field once chosen. */
  label: string;
  /** Its own `disabled` attribute, or the one of its `<optgroup>`. */
  disabled: boolean;
  /** Authored `selected` attribute — seeds the initial value. */
  selected: boolean;
  /** Label of the `<optgroup>` around the option, if any. */
  group?: string;
  /** Rich inner markup (from a non-empty `<option>`), projected into the row. */
  html?: string;
}

/** Read the options of a `<datalist>`, in order, each one with its group. */
export function readOptions(list: HTMLDataListElement | null): OptionItem[] {
  // Not `list.options`: Firefox leaves disabled options out of it.
  const options = list ? Array.from(list.querySelectorAll('option')) : [];
  return options.map((option) => {
    const optgroup = option.closest('optgroup');
    return {
      value: option.value,
      label: richOptionLabel(option),
      // `option.disabled` does not say that its group is.
      disabled: option.disabled || (optgroup?.disabled ?? false),
      selected: option.hasAttribute('selected'),
      group: optgroup?.label.trim() || undefined,
      html: option.childElementCount > 0 ? option.innerHTML : undefined,
    };
  });
}

/**
 * Render the options, those that follow each other in the same group under its
 * title. `index` runs over the whole list: ids, `aria-activedescendant` and the
 * pointer all count the rows, whatever their group.
 *
 * The title is hidden from assistive tech, which reads it as the name of the
 * group. The role is not on the `<li>`: an `<li>` may not be a `group`.
 * Styles: `.group` in styles/picker-core.css.
 */
export function renderOptionGroups<T extends OptionItem>(
  items: readonly T[],
  renderOption: (item: T, index: number) => TemplateResult,
): TemplateResult[] {
  const rows: TemplateResult[] = [];
  for (let i = 0; i < items.length;) {
    const { group } = items[i];
    if (!group) {
      rows.push(renderOption(items[i], i));
      i++;
      continue;
    }
    const options: TemplateResult[] = [];
    for (; items[i]?.group === group; i++) options.push(renderOption(items[i], i));
    rows.push(
      html`<li
        class="group"
        role="presentation"
      >
        <div
          role="group"
          aria-label=${group}
        >
          <div
            class="group-label"
            part="group-label"
            aria-hidden="true"
          >
            ${group}
          </div>
          <ul
            class="group-options"
            role="presentation"
          >
            ${options}
          </ul>
        </div>
      </li>`,
    );
  }
  return rows;
}

/**
 * The title to bring into view together with an option: the one of its group,
 * when no option above it in the group can be reached.
 */
export function groupTitleOf(option: Element): HTMLElement | null {
  const group = option.closest('.group');
  const first = group?.querySelector('.option:not([aria-disabled="true"])');
  return first === option ? group!.querySelector<HTMLElement>('.group-label') : null;
}
