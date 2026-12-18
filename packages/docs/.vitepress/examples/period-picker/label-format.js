// Names the period with its days: “Q4 2026 · Oct 1 – Dec 17”.
export function withDays(picker) {
  picker.valueFormatter = ({ value, text, start, end, lang }) => {
    // A custom range already names its days.
    if (value.includes('/')) return text;
    const days = new Intl.DateTimeFormat(lang, { month: 'short', day: 'numeric' });
    return `${text} · ${days.formatRange(new Date(`${start}T00:00`), new Date(`${end}T00:00`))}`;
  };
}
