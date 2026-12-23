/*
 * cem-plugin: omit-css-property
 *
 * CEM copies every CSS custom property of a superclass into its subclasses,
 * including one the subclass has no use for: `l-drawer` extends `l-dialog` but
 * is sized with `--size`, so `--width` does nothing there. A tag on the subclass
 * keeps it out of the reference:
 *
 *   @omitCssProperty --width
 */
const TAG = 'omitcssproperty';

export function omitCssPropertyPlugin() {
  return {
    name: 'luxen-omit-css-property',
    analyzePhase({ ts, node, moduleDoc }) {
      if (!ts.isClassDeclaration(node) || !node.name) return;
      const decl = moduleDoc.declarations?.find((d) => d.name === node.name.getText());
      if (!decl) return;
      const omitted = (node.jsDoc ?? [])
        .flatMap((doc) => doc.tags ?? [])
        .filter((tag) => tag.tagName?.getText().toLowerCase() === TAG)
        .map((tag) => ts.getTextOfJSDocComment(tag.comment)?.trim())
        .filter(Boolean);
      if (omitted.length) decl._omittedCssProperties = omitted;
    },
    // Inheritance is resolved by then: CEM's own plugins run first.
    packageLinkPhase({ customElementsManifest }) {
      for (const mod of customElementsManifest.modules ?? []) {
        for (const decl of mod.declarations ?? []) {
          const omitted = decl._omittedCssProperties;
          if (!omitted) continue;
          decl.cssProperties = decl.cssProperties?.filter((p) => !omitted.includes(p.name));
          delete decl._omittedCssProperties;
        }
      }
    },
  };
}
