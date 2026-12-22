// Shows the prices as the thumbs move, and has them read as “$80”.
export function showPrices(filter) {
  const slider = filter.querySelector('l-slider');
  const text = filter.querySelector('.price-filter-value');
  const price = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  slider.valueFormatter = (value) => price.format(value);
  slider.addEventListener('input', (event) => {
    text.textContent = event.values.map((value) => price.format(value)).join(' – ');
  });
}
