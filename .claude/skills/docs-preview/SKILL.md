---
name: docs-preview
description: Runs the Luxen docs site and checks a change in a browser, from this worktree. Use it to start, run, open or preview the docs or an element page; to see, check, verify or screenshot what an element or a docs page looks like after a change (also in French, "vérifier visuellement", "capture", "voir le rendu"); to measure what a CSS rule computes; and to attach screenshots to a pull request ("artefacts"). Not for the component test suites, which run with `pnpm test:components`.
---

# Docs preview

The docs (`packages/docs`, VitePress) load `luxen-ui` from its build output,
`packages/ui/dist/`, never from `src/`. Most "my change does not show" reports
come from a stale `dist` or from a server running in another checkout.

## 1. Build what the page reads

From `packages/ui`, after the change:

| Changed                                     | Run                                                        |
| ------------------------------------------- | ---------------------------------------------------------- |
| Light-DOM element CSS (`src/css/`)          | `pnpm run build:css`                                       |
| Element TypeScript or shadow CSS            | `pnpm build`                                               |
| Token values (`packages/design-tokens/src`) | `vp run @luxen-ui/design-tokens#build`, then the row above |

A fresh worktree has no `node_modules`: run `pnpm install` then
`vp run -r build` from the worktree root first.

## 2. Start the server from this worktree

`preview_start({ name: 'docs' })` resolves `.claude/launch.json` from the
session's launch directory, so from a worktree it serves the **main checkout**
(`/Users/lx/Code/zedix/luxen`), not your code. Start the server yourself, in
the background, on a free port:

```bash
lsof -nP -iTCP:5291 -sTCP:LISTEN   # pick another port if this prints a listener
DOCS_PORT=5291 pnpm --filter @luxen-ui/docs dev
```

- Only `DOCS_PORT` moves the port: the config pins `vite.server.port`, so
  `--port` is ignored, and `strictPort` makes a held port fail.
- Port 5273 (the default) is often held by another checkout or worktree. Never
  stop a server you did not start.
- The server listens on `127.0.0.1` only. Give the user
  `http://127.0.0.1:<port>/…`, never `localhost`, which may resolve to `::1`
  and fail.
- Never commit a port change to `.claude/launch.json`.

Then open the page: `preview_start({ url: 'http://127.0.0.1:5291/elements/<name>' })`.

## 3. Restart after a rebuild

A running server keeps serving the old `dist/css/elements/*.css` of light-DOM
elements after `build:css`: reloading the page or touching `tailwind.css` does
not help. Stop the server and start it again before judging the page. A new
`.md` page can 404 on a stale route manifest: clear
`packages/docs/.vitepress/cache` and restart.

## 4. Check it

- **Numbers** (computed style, a custom property, a size): `javascript_tool` in
  the Preview pane works even when the pane is hidden. Read a value the change
  sets, to prove the new CSS is served.
- **Feature support**: the Preview pane's Chrome lags behind Baseline, so a
  `CSS.supports()` false there is not proof. Check web-features or the
  `modern-web-guidance` skill.
- **Screenshots**: the Preview pane is usually hidden and returns blank
  captures. Use Claude in Chrome (`mcp__claude-in-chrome__*`) on the same URL.
  For a before/after, inject an unlayered `<style>` restoring the old rules
  under a `.old` class, then lay out old/new × light/dark panes: unlayered
  rules beat `@layer components`.
- **Dark captures from a Playwright script**: the docs ignore an emulated
  `colorScheme`. Set `localStorage['vitepress-theme-appearance'] = 'dark'` in an
  init script, or the "dark" capture comes out light.
- **Without a browser tool**, measure with headless Chrome: a probe page in the
  scratchpad that inlines `dist/css/tokens.css` and the element sheets,
  hand-written hydrated markup, a stub `customElements.define('l-x', class
  extends HTMLElement {})` so `:defined` matches, and a script that writes one
  line `RESULT a=… b=…` into a `<pre>`:

  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu \
    --virtual-time-budget=3000 --dump-dom "file://$PROBE" | grep -o 'RESULT[^<]*'
  ```

  Check that the probe contains the new rule before trusting a pass.

## 5. Screenshots on a pull request

Put them in the PR's **Artifacts** tab, never on a branch of the repo:

```bash
gh pr-artifact publish <number> 'screenshots.md#Screenshots' --attach 'shot.png#alt text'
```

`screenshots.md` references the images by file name; the published URLs
(`github.com/user-attachments/assets/…`) can be reused in the PR body.

## Before you finish

Stop the server you started (by its task id), and give the user the
`127.0.0.1` URL if you leave it running.
