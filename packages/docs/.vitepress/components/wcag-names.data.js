// Build-time loader for the names of the WCAG success criteria, by number
// (`{ '1.4.10': 'Reflow' }`), shown next to each number by AccessibilityTable.
// They come from the official list the check script reads, so a page cites a
// number and never writes its name.
//
// A component imports it, so it ships with every docs page: names only, never
// the RGAA list, whose titles are whole questions in French.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const criteriaPath = fileURLToPath(
  new URL('../../../ui/scripts/a11y-criteria.json', import.meta.url),
);

export default {
  watch: [criteriaPath],
  load() {
    const { wcag } = JSON.parse(readFileSync(criteriaPath, 'utf8'));
    return Object.fromEntries(Object.entries(wcag).map(([number, { title }]) => [number, title]));
  },
};
