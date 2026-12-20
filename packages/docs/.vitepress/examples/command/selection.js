// Shows the chosen row. Here the app runs the command named by `event.value`:
// it navigates or calls an action. The dialog closes on its own.
export function selection(dialog) {
  const output = dialog.parentElement.querySelector('output');
  dialog.querySelector('l-command').addEventListener('select', (event) => {
    output.value = event.item.label;
  });
}
