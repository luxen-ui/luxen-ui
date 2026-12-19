import { comparisonPeriod, formatPeriod, parsePeriod } from 'luxen-ui/period-picker';

// A year's previous period is the previous year: it keeps the generic name.
const UNITS = { month: 'month', quarter: 'quarter', half: 'half-year' };
// Days named as the picker names a range: “October 1 – December 17, 2025”.
const daysOf = ({ start, end }) => formatPeriod(`${start}/${end}`);

// The second segment of the period control: “Compare” while off, else
// “Compared with” and the period compared against.
export function comparePeriods(header, mode = 'previous-year') {
  const picker = header.querySelector('l-period-picker');
  const menu = header.querySelector('l-dropdown');
  const trigger = menu.querySelector('[slot="trigger"]');
  const item = (value) => menu.querySelector(`[value="${value}"]`);

  // Why the period has no previous period to compare with, or '' when it has one.
  const previousIssue = (period) => {
    if (period?.kind === 'year') {
      return picker.inProgress ? 'Not for a year to date' : 'Same as the previous year';
    }
    if (period?.kind === 'range') return 'None for a custom range';
    return '';
  };

  // A rolling or custom period has no name: it goes by its days.
  const daysNamed = (period) => period.kind === 'rolling' || period.kind === 'range';
  // The period compared against: a calendar one by its name, “Q4 2025”, even
  // while in progress.
  const nameOf = (period, value) =>
    daysNamed(period)
      ? daysOf(picker.comparisonPeriod(value))
      : formatPeriod(comparisonPeriod(picker.value, value, { max: '9999-12-31' }).value);
  // In the menu, the exact days once the period is in progress: it is then
  // compared day for day, and “Q4 2025” covers only October 1 – December 17.
  const suffixOf = (period, value) =>
    picker.inProgress ? daysOf(picker.comparisonPeriod(value)) : nameOf(period, value);

  const update = () => {
    const period = parsePeriod(picker.value);
    const issue = previousIssue(period);
    // A previous period that no longer makes sense falls back to the previous year.
    if (issue && mode === 'previous-period') mode = 'previous-year';
    const on = Boolean(period) && mode !== 'none';

    const previous = item('previous-period');
    previous.disabled = Boolean(issue);
    previous.querySelector('.previous-label').textContent = UNITS[period?.kind]
      ? `Previous ${UNITS[period.kind]}`
      : 'Previous period';
    for (const value of ['previous-year', 'previous-period']) {
      const suffix = item(value).querySelector('[slot="suffix"]');
      suffix.textContent =
        value === 'previous-period' && issue ? issue : period ? suffixOf(period, value) : '';
    }
    item(mode).checked = true;

    // On, the pill takes the icon's place and the name reads as the period's.
    trigger.querySelector('.compare-icon').hidden = on;
    trigger.querySelector('.compare-pill').hidden = !on;
    const text = trigger.querySelector('.compare-text');
    text.classList.toggle('font-semibold', on);
    text.textContent = on ? nameOf(period, mode) : 'Compare';
  };

  menu.addEventListener('select', (event) => {
    mode = event.item.value;
    update();
    // One choice is enough: a radio item would keep the menu open.
    menu.hide();
    trigger.focus();
  });
  picker.addEventListener('change', update);

  // The dot says filters are on; the tags below name them.
  const applied = header.querySelector('.filters-applied');
  const showFilters = () => {
    const on = applied.querySelectorAll('l-tag').length > 0;
    applied.hidden = !on;
    header.querySelector('.filters-dot').hidden = !on;
    header.querySelector('.filters-on').hidden = !on;
  };
  for (const tag of applied.querySelectorAll('l-tag')) {
    // The tag removes itself after the event.
    tag.addEventListener('remove', () => setTimeout(showFilters));
  }
  void customElements.whenDefined(picker.localName).then(update);
}
