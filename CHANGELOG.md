# Changelog

Every change that reaches `main` bumps `version` in `.claude-plugin/plugin.json`
and gets a line here, so installs with auto-update pick it up.

## 0.1.0

- First public version, ported from the `relevo` mod.
- `/follow-up` and a “New session” button: checks nothing is unpushed, writes a
  handoff as a side question, creates a cloud session with the same
  environment, repository and branch, and renames the previous session.
- Panel with dropdowns: mode (`manual`, `warn`, `intercept`), threshold,
  rename, handoff effort, what the new session does first, block on stash.
- Without a connected app, the threshold warning goes as a note Claude passes on.
- `/follow-up status` diagnostics: connected apps, connections since load, and
  which apps asked to draw the band.
