// A click and the keys fire the same `select` event.
export function shortcutMenu(dropdown) {
  const output = dropdown.parentElement.querySelector('output');
  dropdown.addEventListener('select', (event) => {
    output.value = `Selected: ${event.item.getTextLabel()}`;
  });
}
