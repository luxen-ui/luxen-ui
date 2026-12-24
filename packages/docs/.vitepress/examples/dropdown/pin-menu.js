// The menu has no trigger: a right-click on the pin opens it at the pointer.
// A map library's marker event works the same: pass its pointer coordinates.
export function pinMenu(menu) {
  const pin = menu.parentElement.querySelector('.pin');
  pin.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    menu.show({ x: event.clientX, y: event.clientY });
  });

  // A click, Enter or Space opens the same menu, below the pin.
  pin.addEventListener('click', () => {
    const { left, bottom } = pin.getBoundingClientRect();
    menu.show({ x: left, y: bottom });
  });
}
