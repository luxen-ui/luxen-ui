// Opens the palette with ⌘K or Ctrl+K, and lists the commands last run first,
// each with a "Remove from history" action: its history icon turns into a
// cross under the pointer. The dialog closes on its own once a row is chosen.
export function commandPalette(dialog) {
  const command = dialog.querySelector('l-command');
  const output = dialog.parentElement.querySelector('output');
  // A recent row's action, copied for each command run.
  const removeAction = command.querySelector('[slot="action"]').cloneNode(true);

  // In the capture phase, so the palette wins over any other ⌘K on the page
  // (this site's own search uses it too). Once the reader leaves the page, the
  // dialog is gone: the listener removes itself and leaves ⌘K to the site.
  window.addEventListener(
    'keydown',
    function onKeyDown(event) {
      if (!dialog.isConnected) {
        window.removeEventListener('keydown', onKeyDown, { capture: true });
        return;
      }
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        event.stopPropagation();
        dialog.open = !dialog.open;
      }
    },
    { capture: true },
  );

  const rows = () => [...command.querySelectorAll('l-command-item')];
  const isRecent = (row) => row.querySelector('[slot="action"]') !== null;

  // A command run goes to the top, with its action.
  command.addEventListener('select', (event) => {
    output.value = event.item.label;
    if (!isRecent(event.item)) event.item.append(removeAction.cloneNode(true));
    command.prepend(event.item);
  });

  // Its action (a click, or Shift+Backspace on the active row) takes it out of
  // the history: back among the other commands, in alphabetical order.
  command.addEventListener('click', (event) => {
    const action = event.target.closest('[slot="action"]');
    if (!action) return;
    const row = action.closest('l-command-item');
    action.remove();
    const after = rows().find(
      (other) => !isRecent(other) && other !== row && other.label > row.label,
    );
    if (after) after.before(row);
    else command.append(row);
  });
}
