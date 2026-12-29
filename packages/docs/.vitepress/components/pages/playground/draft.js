/**
 * The code being edited, kept for this tab under the hash of its link. The hash only
 * follows half a second after the last key, and does not hold the code to reset to.
 *
 * @typedef {{ html: string, css: string, js: string }} Code
 */

const key = (hash) => `playground:${hash}`;

/** @returns {{ start: Code, code: Code } | null} */
export function readDraft(hash) {
  try {
    return JSON.parse(sessionStorage.getItem(key(hash)));
  } catch {
    return null;
  }
}

/** @param {{ start: Code, code: Code } | null} draft `null` when there is nothing to keep. */
export function writeDraft(hash, draft) {
  try {
    if (draft) sessionStorage.setItem(key(hash), JSON.stringify(draft));
    else sessionStorage.removeItem(key(hash));
  } catch {
    // Storage blocked or full: the link still holds the code.
  }
}
