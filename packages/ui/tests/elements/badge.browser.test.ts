import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/badge/index.js';
import type { Badge } from '../../src/html/elements/badge/index.js';

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(markup: string): Promise<Badge> {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  const badge = host.querySelector<Badge>('l-badge')!;
  await badge.updateComplete;
  return badge;
}

describe('A page or a framework owns the content of a badge', () => {
  it('finds only its own nodes in it', async () => {
    const badge = await mount('<l-badge>Pending</l-badge>');
    expect(badge.innerHTML).toBe('Pending');
  });

  it('can replace the label, then change the variant', async () => {
    const badge = await mount('<l-badge variant="warning">Pending</l-badge>');
    badge.textContent = 'Shipped';
    badge.variant = 'success';
    await badge.updateComplete;
    expect(badge.textContent).toBe('Shipped');
    expect(badge.getAttribute('variant')).toBe('success');
  });
});
