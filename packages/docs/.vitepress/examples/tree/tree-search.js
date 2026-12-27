// Searches the tree as the user types, and says how many items match.
export function searchTree(root) {
  const tree = root.querySelector('l-tree');
  const status = root.querySelector('.search-status');

  root.querySelector('input').addEventListener('input', async (event) => {
    tree.query = event.target.value;
    await tree.updateComplete;
    const count = tree.getMatches().length;
    status.textContent = tree.query.trim()
      ? `${count || 'No'} ${count === 1 ? 'result' : 'results'}`
      : '';
  });
}
