// Reads “40%” instead of “40”.
export function showPercent(slider) {
  slider.valueFormatter = (value) => `${value}%`;
}
