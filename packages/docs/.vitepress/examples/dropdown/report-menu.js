// Runs the action whose `value` was selected.
export function reportMenu(dropdown) {
  const output = dropdown.parentElement.querySelector('.report-action');
  const actions = {
    duplicate: () => (output.value = 'Report duplicated.'),
    archive: () => (output.value = 'Report archived.'),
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
