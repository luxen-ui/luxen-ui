import { describe, expect, it } from 'vite-plus/test';
import { isSafeHref, normalizeHref } from '../src/html/elements/prose-editor/links.js';

describe('prose editor links', () => {
  it.each([
    ['example.com', 'https://example.com'],
    [' example.com/a b ', 'https://example.com/a b'],
    ['HTTPS://example.com', 'HTTPS://example.com'],
    ['localhost:3000/x', 'https://localhost:3000/x'],
    ['/pricing', '/pricing'],
    ['#faq', '#faq'],
    ['?page=2', '?page=2'],
    ['./next', './next'],
    ['ada@example.com', 'mailto:ada@example.com'],
    ['mailto:ada@example.com', 'mailto:ada@example.com'],
    ['tel:0123456789', 'tel:0123456789'],
    ['javascript:alert(1)', 'javascript:alert(1)'],
  ])('reads %s as %s', (typed: string, href: string) => {
    expect(normalizeHref(typed)).toBe(href);
  });

  it.each(['https://example.com', '/pricing', '#faq', 'mailto:ada@example.com', 'tel:0123'])(
    'accepts %s',
    (href: string) => {
      expect(isSafeHref(href)).toBe(true);
    },
  );

  it.each([
    'javascript:alert(1)',
    ' java\nscript:alert(1)',
    '\u0001javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    'blob:https://example.com/x',
    'https://',
  ])('refuses %j', (href: string) => {
    expect(isSafeHref(href)).toBe(false);
  });
});
