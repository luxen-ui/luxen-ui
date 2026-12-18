/*
 * cem-plugin: union-values
 *
 * The analyzer gives a property's type as written (`SelectSize`), which tells a
 * reader nothing about what to write in HTML. This plugin type-checks every
 * element module with the TypeScript instance the analyzer itself runs, and on
 * each field typed as a union of string literals records its members, in the
 * order the union is written (also through nested aliases and across packages:
 * floating-ui's `Placement`):
 *
 *   @property({ reflect: true }) accessor size: SelectSize = 'md';
 *   → member._values = ['xs', 'sm', 'md', 'lg', 'xl']
 *
 * A lone literal counts (`tone: 'danger' | undefined` → ['danger']). A type
 * that isn't made of string literals only, once `undefined` and `null` are
 * dropped (boolean, number, function, object…), gets nothing.
 * scripts/normalize-metadata.mjs publishes the list as `properties[].values`.
 */
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

// The TypeScript instance the analyzer itself runs, handed to analyzePhase.
let ts;

function createChecker(files) {
  const configPath = resolve(PKG_ROOT, 'tsconfig.json');
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) {
    throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  }
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, PKG_ROOT);
  const program = ts.createProgram({ rootNames: files, options });
  return { program, checker: program.getTypeChecker() };
}

export function unionValuesPlugin() {
  return {
    name: 'luxen-union-values',
    analyzePhase(context) {
      ts ??= context.ts;
    },
    packageLinkPhase({ customElementsManifest }) {
      const modules = (customElementsManifest.modules ?? []).filter((m) =>
        m.declarations?.some((d) => d.tagName),
      );
      const fileOf = (m) => resolve(PKG_ROOT, m.path);
      const { program, checker } = createChecker(modules.map(fileOf));

      const isNullish = (t) => (t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)) !== 0;

      // The members as written: walks the union through nested aliases
      // (`type Placement = Side | AlignedPlacement`). Null as soon as a member
      // is neither a string literal nor an alias, to fall back on the
      // checker's own order.
      const written = (node, seen = new Set()) => {
        if (!node) return null;
        if (ts.isParenthesizedTypeNode(node)) return written(node.type, seen);
        if (ts.isUnionTypeNode(node)) {
          const out = [];
          for (const member of node.types) {
            const values = written(member, seen);
            if (!values) return null;
            out.push(...values);
          }
          return out;
        }
        if (node.kind === ts.SyntaxKind.UndefinedKeyword) return [];
        if (ts.isLiteralTypeNode(node)) {
          if (ts.isStringLiteral(node.literal)) return [node.literal.text];
          return node.literal.kind === ts.SyntaxKind.NullKeyword ? [] : null;
        }
        if (ts.isTypeReferenceNode(node) && !node.typeArguments?.length) {
          let symbol = checker.getSymbolAtLocation(node.typeName);
          if (symbol && symbol.flags & ts.SymbolFlags.Alias)
            symbol = checker.getAliasedSymbol(symbol);
          const decl = symbol?.declarations?.find(ts.isTypeAliasDeclaration);
          if (!decl || seen.has(decl)) return null;
          seen.add(decl);
          return written(decl.type, seen);
        }
        return null;
      };

      const valuesOf = (symbol) => {
        const type = checker.getTypeOfSymbol(symbol);
        const members = (type.isUnion() ? type.types : [type]).filter((t) => !isNullish(t));
        if (!members.length || !members.every((t) => t.isStringLiteral())) return null;
        const resolved = members.map((t) => t.value);
        const decl = symbol.declarations?.[0];
        const ordered = decl?.type ? written(decl.type) : null;
        const sameSet =
          ordered &&
          new Set(ordered).size === resolved.length &&
          ordered.every((v) => resolved.includes(v));
        return sameSet ? [...new Set(ordered)] : resolved;
      };

      for (const mod of modules) {
        const source = program.getSourceFile(fileOf(mod));
        for (const decl of mod.declarations ?? []) {
          if (!decl.tagName) continue;
          const node = source?.statements.find(
            (s) => ts.isClassDeclaration(s) && s.name?.text === decl.name,
          );
          if (!node) throw new Error(`union-values: class ${decl.name} not found in ${mod.path}.`);
          const classType = checker.getTypeAtLocation(node);
          for (const member of decl.members ?? []) {
            if (member.kind !== 'field') continue;
            const symbol = classType.getProperty(member.name);
            const values = symbol && valuesOf(symbol);
            if (values) member._values = values;
          }
        }
      }
    },
  };
}
