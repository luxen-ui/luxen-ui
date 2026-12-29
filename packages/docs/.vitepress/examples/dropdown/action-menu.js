// Runs the action whose `value` was selected.
export function actionMenu(dropdown) {
  const output = dropdown.parentElement.querySelector('output');
  const actions = {
    duplicate: () => (output.value = 'Duplicated.'),
    archive: () => (output.value = 'Archived.'),
    'copy-link': (event) => {
      // The menu stays open, and its item confirms.
      event.preventDefault();
      event.item.textContent = 'Link copied';
    },
  };

  dropdown.addEventListener('select', (event) => actions[event.value](event));

  dropdown.addEventListener('after-hide', () => {
    dropdown.querySelector('[value="copy-link"]').textContent = 'Copy link';
  });
}
