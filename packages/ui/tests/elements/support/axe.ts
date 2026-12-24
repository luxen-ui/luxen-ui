import axe, { type AxeResults, type NodeResult, type Result, type RunOptions } from 'axe-core';
import type { DisabledRule, UndecidedResult } from './a11y-fixture.js';

/**
 * Rule tags the suite gates on. `wcag22aa` is deliberate: RGAA 5 (the French
 * referential, due late 2026) tracks WCAG 2.2, so we hold elements to 2.2 AA now
 * (target-size, focus-not-obscured, …). `best-practice` adds what WCAG does not
 * ask for but a user feels: heading order, one name per landmark, …
 */
export const RULE_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22aa',
  'best-practice',
] as const;

/** `region` wants all content inside landmarks: a rule for a page, not for one element. */
const PAGE_RULES = { region: { enabled: false } };

/**
 * By default axe gives up on text made of symbols only (the ⇧⌘ of a shortcut) and
 * on a single character with a low contrast (a digit of a code). Luxen draws both
 * as text, so they are measured like the rest.
 */
const CHECKS = {
  'color-contrast': { options: { ignoreUnicode: false, ignoreLength: true } },
};

/**
 * Run axe over `context` (default `document.body`, so top-layer content — open
 * `[popover]` panels, `showModal()` dialogs — is in scope). axe pierces open
 * shadow roots natively. Only the tags above are checked; `disabledRules` are
 * switched off (each must carry a justification at the fixture level).
 */
export async function runAxe(
  context: Element | Document = document.body,
  disabledRules: DisabledRule[] = [],
): Promise<AxeResults> {
  const rules = Object.fromEntries(disabledRules.map((r) => [r.id, { enabled: false }]));
  // `checks` is an option axe reads at run time that its types leave out.
  const options: RunOptions & { checks: typeof CHECKS } = {
    runOnly: { type: 'tag', values: [...RULE_TAGS] },
    rules: { ...PAGE_RULES, ...rules },
    checks: CHECKS,
    resultTypes: ['violations', 'incomplete'],
  };
  return axe.run(context, options);
}

/** Why axe could not decide on a node: the `messageKey` of its check, if it gives one. */
function causeOf(node: NodeResult): string | undefined {
  return [...node.any, ...node.all, ...node.none].find((c) => c.data?.messageKey)?.data.messageKey;
}

/**
 * What axe could not decide (`incomplete`), minus what the fixture accounts for.
 * A result left here is a check nobody made: neither axe nor a reviewer.
 */
export function unexplained(incomplete: Result[], undecided: UndecidedResult[] = []): Result[] {
  return incomplete
    .map((result) => ({
      ...result,
      nodes: result.nodes.filter(
        (node) => !undecided.some((u) => u.id === result.id && u.cause === causeOf(node)),
      ),
    }))
    .filter((result) => result.nodes.length > 0);
}

/** `formatViolations` for undecided results, with the `cause` an exception must name. */
export function formatUndecided(results: Result[]): string {
  return results
    .map((r) => {
      const nodes = r.nodes
        .map((n) => {
          const message = [...n.any, ...n.all, ...n.none].map((c) => c.message).join(' ');
          return `    • ${n.target.flat().join(' ')}\n        cause: ${causeOf(n) ?? 'none given'} — ${message}`;
        })
        .join('\n');
      return `  ? ${r.id} — axe could not decide\n${nodes}\n    ↳ ${r.helpUrl}`;
    })
    .join('\n\n');
}

/**
 * Render violations as a readable, copy-pasteable report — this IS the product
 * of a red run: a reviewer must be able to diagnose without rerunning locally.
 * One block per violation: rule id, impact, help text, each affected selector
 * with its failure summary, and the Deque help URL.
 */
export function formatViolations(violations: Result[]): string {
  if (violations.length === 0) return 'no violations';
  return violations
    .map((v) => {
      const nodes = v.nodes
        .map((n) => {
          const selector = Array.isArray(n.target) ? n.target.join(' ') : String(n.target);
          const summary = (n.failureSummary ?? '').replace(/\n/g, '\n        ');
          return `    • ${selector}\n        ${summary}`;
        })
        .join('\n');
      return `  ✖ ${v.id} [${v.impact ?? 'n/a'}] — ${v.help}\n${nodes}\n    ↳ ${v.helpUrl}`;
    })
    .join('\n\n');
}
