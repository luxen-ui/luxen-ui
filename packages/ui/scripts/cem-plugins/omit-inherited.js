/*
 * cem-plugin: omit-inherited
 *
 * An element that extends another one inherits its whole API in the manifest,
 * including what the subclass turns off: `l-alert-dialog` renders its own footer
 * and forces `light-dismiss` off. A custom `@omit` JSDoc tag on the class removes
 * such an entry, so the reference tables do not offer an option with no effect:
 *
 *   @omit attribute light-dismiss
 *   @omit slot footer
 *
 * A tag that matches nothing fails the build: the parent renamed or dropped it.
 *
 * Stashes during analyzePhase, applies during packageLinkPhase, once the
 * analyzer has copied the inherited entries.
 */
const stash = new Map(); // key: `${modulePath}#${className}` → [{ kind, name }]

function tagComment(tag) {
  return typeof tag.comment === 'string'
    ? tag.comment
    : (tag.comment ?? []).map((c) => c.text).join('');
}

function without(list, matches) {
  return (list ?? []).filter((entry) => !matches(entry));
}

export function omitInheritedPlugin() {
  return {
    name: 'luxen-omit-inherited',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node) || !node.name) return;
      const omitted = [];
      for (const doc of node.jsDoc ?? []) {
        for (const tag of doc.tags ?? []) {
          if (tag.tagName?.getText() !== 'omit') continue;
          const [kind, name] = tagComment(tag).trim().split(/\s+/);
          omitted.push({ kind, name });
        }
      }
      if (omitted.length) stash.set(`${moduleDoc.path}#${node.name.getText()}`, omitted);
    },
    packageLinkPhase({ customElementsManifest }) {
      for (const mod of customElementsManifest.modules ?? []) {
        for (const decl of mod.declarations ?? []) {
          for (const { kind, name } of stash.get(`${mod.path}#${decl.name}`) ?? []) {
            const label = `${decl.name}: @omit ${kind} ${name}`;
            if (kind === 'attribute') {
              const isIt = (m) => m.attribute === name;
              if (!decl.members?.some(isIt)) throw new Error(`${label} matches no attribute`);
              decl.members = without(decl.members, isIt);
              decl.attributes = without(decl.attributes, (a) => a.name === name);
            } else if (kind === 'slot') {
              const isIt = (s) => s.name === name;
              if (!decl.slots?.some(isIt)) throw new Error(`${label} matches no slot`);
              decl.slots = without(decl.slots, isIt);
            } else {
              throw new Error(`${label}: expected "attribute" or "slot"`);
            }
          }
        }
      }
    },
  };
}
