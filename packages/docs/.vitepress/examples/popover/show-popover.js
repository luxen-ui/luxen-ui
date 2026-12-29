export function showPopover(popover) {
  const button = popover.parentElement.querySelector('.show-popover');
  button.addEventListener('click', () => popover.show());
}
