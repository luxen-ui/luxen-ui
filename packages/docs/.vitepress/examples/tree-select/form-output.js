// Shows the data the form submits, instead of leaving the page.
export function showSubmission(form) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // A file field would give a File: its name stands for it.
    const entries = [...new FormData(form)].map(
      ([name, value]) => `${name}: ${typeof value === 'string' ? value : value.name}`,
    );
    form.querySelector('.form-data').value = entries.join('\n') || 'No data';
  });
}
