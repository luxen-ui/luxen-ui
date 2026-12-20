// Finds the file that was right-clicked, shows it in the menu, and acts on it.
export function fileMenu(dropdown) {
  const list = dropdown.querySelector('[slot="trigger"]');
  const output = dropdown.parentElement.querySelector('.file-action');
  let row = null;

  // On the area itself, so that it runs before the menu opens.
  list.addEventListener('contextmenu', (event) => {
    row = event.target.closest('li');
    // Between two rows: no menu.
    if (!row) return event.preventDefault();
    row.toggleAttribute('data-active', true);
    dropdown.querySelector('.file-name').textContent = row.dataset.file;
  });

  dropdown.addEventListener('hide', () => row?.removeAttribute('data-active'));

  // `event.item` is the chosen action, `row` the file it applies to.
  dropdown.addEventListener('select', (event) => {
    output.value = `${event.item.textContent.trim()}: ${row.dataset.file}`;
  });
}
