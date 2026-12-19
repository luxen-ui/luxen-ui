---
allowed-tools: Bash(git add:*), Bash(git status:*), Bash(git commit:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Read, Write
description: Create a git commit (with optional changeset)
---

User context: $ARGUMENTS

## Context

- Status: !`git status`
- Diff: !`git diff HEAD`
- Queued changesets: !`ls .changeset/*.md 2>/dev/null | grep -v README`

## Rules

- Commit message: conventional commit (`commitlint.config.js`). Scope, when given, is one of `css`, `elements`, `docs`, `deps`, `monorepo`, `ai` (never `ui`). Subject in lower case, element and file names included.
- Changeset when the change has a user-facing impact (behavior, API, styling, performance), and then the type is `feat` or `fix`, which the PR title will carry: the 🦋 check requires one for those types and ignores the others. No changeset, not even an empty one, when nothing changes for users (`docs`, `chore`, `test`, an internal `refactor`…). Skip it too when one is already queued for this change.
- Changeset: `patch` or `minor` only — **never `major`** (0.x: a breaking change is `minor`). List `luxen-ui` only, never `@luxen-ui/design-tokens`: that package is private (its tokens ship inlined in `luxen-ui`), and a changeset mixing it with `luxen-ui` fails the check.
- Changeset body: the first paragraph is a **one-line summary** (≤ ~80 characters, English, no trailing period), e.g. `` `l-tabs`: disabled tabs are skipped and can't be selected ``. Lead with the element or module in backticks, say what changes for the user. Then a blank line, then the full detail (behavior, edge cases, migration). The docs Changelog page shows the summary and folds the detail away. Start the summary with `**Breaking:**` when users must change their code.
- If the user's confirmation reply contains "amend", amend the previous commit (`git commit --amend`) instead of creating a new one.

## Task

1. Draft the commit message and (if needed) a changeset.
2. Show the plan and **ask "Ok?" — wait for explicit confirmation** before staging/committing.
