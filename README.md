<p align="center">
  <img src="docs/assets/banner.svg" alt="follow-up: continue in a fresh Claude Code session, without compacting the one you are in" width="100%">
</p>

<p align="center">
  <b>English</b> · <a href="README.es.md">Español</a> ·
  <a href="https://luispuertollano.github.io/claude-code-session-follow-up/">Website</a> ·
  <a href="docs/guide.md">Guide</a> ·
  <a href="docs/verification.md">Verification status</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

# Session follow-up for Claude Code

Continue your work in a **fresh Claude Code session without compacting the
current one**. One command (or button) checks that everything is pushed,
writes a handoff, opens a new session with the same environment, repository
and branch, and links the two.

```
/follow-up
```

```
New session created: “Fix the login flow · part 2”
https://claude.ai/code/session_…
This session stays as it is, not compacted; the new one knows how to read it.
```

## Why

When a conversation fills its context window, Claude Code **compacts** it: the
older part is replaced by a summary, and whatever the summary leaves out is
gone. `follow-up` does the opposite:

- **The current session is left untouched.** It is not compacted, deleted or
  archived. Everything that happened in it is still there.
- **The new session starts with an empty context** and a structured handoff of
  what matters.
- **If the handoff misses a detail, the new session looks it up** in the
  previous one instead of guessing. It knows the previous session's ID and how
  to read its transcript.

## How it works

<img src="docs/assets/flow.svg" alt="What /follow-up does: check that everything is pushed, write the handoff, create the new session with the same environment, repository and branch, rename the previous one, and the new session reads the handoff" width="100%">

Every new part is created by the first session of the chain, so the whole
chain sits one level deep in the session list:

<img src="docs/assets/chain.svg" alt="Every part hangs from the first session: parts 2, 3 and 4 are nested under part 1, which keeps its whole conversation" width="100%">

The details, step by step, are in the [guide](docs/guide.md#what-happens-when-you-run-it).

## How it compares

| | `/compact` | Copy-paste handoff skill¹ | `/handover` proposal² | **follow-up** |
|---|---|---|---|---|
| The session you were in | replaced by a summary | stays | archived | **stays, not compacted** |
| Who opens the new session | (same session) | you, by pasting | Claude Code | **follow-up**, with the same environment, repository, branch and tags |
| Structured handoff | free summary | fixed sections, with corrections | fixed sections, with rejected approaches | fixed sections, with binding corrections and what was tried or rejected |
| Review the handoff first | no | yes, while pasting | accept / edit / cancel | optional: create, cancel or add notes; kept to paste if creating fails |
| The new session can read the old one | no | no | links only | **yes**, its transcript |
| Where | Claude Code | Claude Code, desktop app, Cowork | Claude Code (not built) | Claude Code: cloud sessions; your computer, experimental |

¹ A `SKILL.md` you copy into your skills folder ([02ui.com](https://02ui.com/skills/claude-code-new-session-without-losing-context/)).
² Feature request [anthropics/claude-code#54254](https://github.com/anthropics/claude-code/issues/54254), closed by a bot for inactivity (“not planned”) with no reply from Anthropic.

## Install

This repository is a plugin marketplace (`session-follow-up`) holding one
plugin, `follow-up`. Pick **one** way per computer, so it does not load twice.

**Recommended: your claude.ai account (every session).** In
[Customize → Plugins](https://claude.ai/customize/plugins): **Add → Add
marketplace** → `LuisPuertollano/claude-code-session-follow-up`, turn on
**Sync automatically**, and add the `follow-up` plugin.

**One computer only**, at the prompt of a terminal session:

```
/plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

**Cloud sessions that follow-up creates** do not get your account's plugins
yet. Give each cloud environment this setup script and variable once:

```bash
rm -rf /opt/follow-up
git clone --depth 1 https://github.com/LuisPuertollano/claude-code-session-follow-up /opt/follow-up || true
```

`CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up`

Why, and what to know about it: [guide → Install](docs/guide.md#install).

## Use

| Command | What it does |
|---|---|
| `/follow-up` | Starts the follow-up now. |
| `/follow-up here` | Creates the new part under this session instead of asking the first one. |
| `/follow-up options` | Opens the panel (or a text menu where no app draws it). |
| `/follow-up status` | Context, state, options, version and connected apps. |

Where the app draws mods, a band above the prompt shows the context used and a
**New session** button. Three modes decide when it steps in: `manual`, `warn`
(the default: a warning at 80 % of the context, counted up to automatic
compaction when that comes first, such as 400k on a 1M model) and `intercept` (also vetoes
automatic compaction). All commands and options:
[guide → Using it](docs/guide.md#using-it).

## Status

What has been checked in a real session, and what only with the test engine,
is listed in [Verification status](docs/verification.md). What changed in each
version: [CHANGELOG](CHANGELOG.md).

## Development

```
claude plugin validate .
claude plugin test .
```

No credentials are needed for either; CI runs both on every push and pull
request. Files and conventions: [guide → Development](docs/guide.md#development).
The images are drawn by `docs/assets/src/make_assets.py`.

## License

[MIT](LICENSE)
