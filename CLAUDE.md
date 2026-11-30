# Working on this repository

This is the `follow-up` Claude Code plugin, published from `main` as the
`session-follow-up` marketplace. Users get every change on `main` through
auto-update, so `main` must always pass its checks.

## Merging

- Work on a branch and open a pull request against `main`.
- **When the `validate` workflow passes on the PR's current head, merge it into
  `main`** (squash) without asking again: the owner has given standing
  permission for this. Merge with the head SHA that passed.
- If `validate` fails, find the cause and fix it on the branch first. Never
  skip, disable or weaken a test to get green.

## Every change

- Run `claude plugin validate .` and `claude plugin test .` before pushing;
  neither needs credentials.
- When the change touches the plugin itself (`hooks/`, `types/`,
  `.claude-plugin/`), bump `version` in `.claude-plugin/plugin.json` and add a
  line to `CHANGELOG.md`, so auto-update picks it up. Documentation-only changes
  keep the version.
- Keep the "Verification status" (`docs/verification.md`) honest: mark what
  was only tested with the simulated engine, and what was checked in a real
  session.
- Documentation is in English and Spanish: `README.md` / `README.es.md`,
  `docs/guide.md` / `docs/es/guia.md`. A change to one updates the other.
  The website and images are generated: edit `docs/assets/src/make_site.py`
  or `make_assets.py` and run them, never the generated files by hand.
- Every function that takes `$` is declared at the top level of
  `hooks/register.tsx`; `claude plugin validate` requires it.
- The repository is public: no secrets, keys or personal data.
