import { comparisonPeriod, formatPeriod, parsePeriod } from 'luxen-ui/period-picker';

// A year's previous period is the previous year: it keeps the generic name.
const UNITS = { month: 'month', quarter: 'quarter', half: 'half-year' };
// Days named as the picker names a range: “December 1 – 17, 2025”.
const daysOf = ({ start, end }) => formatPeriod(`${start}/${end}`);

// A comparison field after the period: “vs Q4 2025”, or “Compare” while off.
export function comparePeriods(header, mode = 'previous-year') {
  const picker = header.querySelector('l-period-picker');
  const menu = header.querySelector('l-dropdown');
  const item = (value) => menu.querySelector(`[value="${value}"]`);

  // Why the period has no previous period to compare with, or '' when it has one.
  const previousIssue = (period) => {
    if (period?.kind === 'year') {
      return picker.inProgress ? 'Not for a year to date' : 'Same as the previous year';
    }
    if (period?.kind === 'range') return 'None for a custom range';
    return '';
  };

  // The period compared against, a calendar one named whole: “Q4 2025”.
  const daysNamed = (period) => period.kind === 'rolling' || period.kind === 'range';
  const nameOf = (period, value) =>
    daysNamed(period)
      ? daysOf(picker.comparisonPeriod(value))
      : formatPeriod(comparisonPeriod(picker.value, value, { max: '9999-12-31' }).value);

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
        value === 'previous-period' && issue ? issue : period ? nameOf(period, value) : '';
    }
    item(mode).checked = true;

    // On, it looks like the period field; off, it offers to compare.
    header.querySelector('.compare-versus').hidden = !on;
    header.querySelector('.compare-prefix').hidden = !on;
    header.querySelector('.compare-icon').name = on
      ? 'lucide:calendar-range'
      : 'lucide:arrow-right-left';
    header.querySelector('.compare-text').textContent = on ? nameOf(period, mode) : 'Compare';
    // A period in progress is compared day for day: “Q4 2025” then covers only Oct 1 – Dec 17.
    // Its field already shows the days of a rolling or custom period.
    const partial = on && picker.inProgress && !daysNamed(period);
    const days = header.querySelector('.compare-days');
    days.hidden = !partial;
    days.textContent = partial ? `Compared with ${daysOf(picker.comparisonPeriod(mode))}` : '';
  };

  menu.addEventListener('select', (event) => {
    mode = event.item.value;
    update();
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
