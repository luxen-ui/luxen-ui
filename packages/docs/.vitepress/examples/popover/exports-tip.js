export function exportsTip(popover) {
  const button = popover.parentElement.querySelector('.show-tip');
  button.addEventListener('click', () => popover.show());
}
