export function renameProject(popover) {
  const name = popover.parentElement.querySelector('.project-name');
  const form = popover.querySelector('form');

  popover.addEventListener('show', () => {
    form.elements.name.value = name.textContent;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    name.textContent = form.elements.name.value;
    popover.hide();
  });
}
