export function fullscreen(gallery, dialog) {
  const larger = dialog.querySelector('l-carousel');

  gallery.addEventListener('fullscreen-request', async () => {
    dialog.open = true;
    await dialog.updateComplete;
    // Measured now that the dialog shows it, it opens on the photo of the gallery.
    larger.embla.reInit();
    larger.goToSnap(gallery.embla.selectedSnap(), true);
  });
}
