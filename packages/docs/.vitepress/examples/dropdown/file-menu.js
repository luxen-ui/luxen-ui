// One menu for every file, opened by a right-click on a row or by its button.
export function fileMenu(dropdown) {
  const list = dropdown.querySelector('[slot="trigger"]');
  const output = dropdown.parentElement.querySelector('.file-action');
  let row = null;

  // Remembers the file and shows its name in the menu.
  function target(element) {
    row = element.closest('li');
    if (!row) return;
    row.toggleAttribute('data-active', true);
    dropdown.querySelector('.file-name').textContent = row.dataset.file;
  }

  // On the area itself, so that it runs before the menu opens.
  list.addEventListener('contextmenu', (event) => {
    target(event.target);
    // Between two rows: no menu.
    if (!row) event.preventDefault();
  });

  // The same menu, below the row's "More actions" button.
  list.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    target(button);
    const { left, bottom } = button.getBoundingClientRect();
    dropdown.show({ x: left, y: bottom });
  });

  dropdown.addEventListener('hide', () => row?.removeAttribute('data-active'));

  // `event.item` is the chosen action, `row` the file it applies to.
  dropdown.addEventListener('select', (event) => {
    output.value = `${event.item.getTextLabel()}: ${row.dataset.file}`;
  });
}
