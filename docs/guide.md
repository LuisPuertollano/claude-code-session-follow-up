# follow-up · Guide

[Español](es/guia.md) · [Home](../README.md) · [Verification status](verification.md) · [Changelog](../CHANGELOG.md)

Everything about how follow-up works, its options and its limits. The short
version is in the [README](../README.md).

## What happens when you run it

<img src="assets/flow.svg" alt="What /follow-up does" width="100%">

```mermaid
flowchart TD
    A["/follow-up or “New session”"] --> B{Is a turn running?}
    B -- yes --> B1[Wait for the turn to finish]
    B -- no --> C[get_session: environment, repository, branch, title]
    C --> D{Everything pushed to GitHub?}
    D -- no --> D1[BLOCKED: list of what is not pushed]
    D -- yes --> E[The model writes the handoff<br/>as a side question that leaves the conversation untouched]
    E --> F[create_session: same environment, repository and branch,<br/>handoff as first message, link to the previous session]
    F --> G[set_session_title: the previous one becomes<br/>“… · part 1 → part 2”]
    G --> H[Link to the new session]
```

1. **Reads the current session** with `get_session` from the
   `claude-code-remote` server: ID, title, environment, repositories, branch
   and tags.
2. **Checks nothing is left unpushed.** The new session starts from a clean
   clone, so it would not see anything that only exists in this container. On
   any of these it **warns and stops**:
   - files with uncommitted changes,
   - new files not added to git,
   - unpushed commits,
   - a branch with commits of its own that no remote branch holds, or a
     detached HEAD on a commit no remote branch holds (a fresh branch, or a
     detached HEAD, with nothing of its own is fine: the new session starts
     from the remote branch that holds it (the default branch when it does) and continues on the session's
     branch, the outcome branch the server records;
     when the clone keeps no remote branches, as in a cloud session, GitHub is
     asked which commit its default branch is on),
   - `git stash` entries (can be turned off),
   - the server's own `unpushed_work` flag,
   - the branch the new session would clone not being on GitHub (checked with
     `git ls-remote`).
3. **Writes the handoff automatically**, with `$.model.fork`: a side question
   about the current conversation that adds nothing to it and does not compact
   it. The handoff has fixed sections (goal, current state, decisions, user
   preferences, user corrections, which bind the new session, what was tried
   or rejected and why, next steps, open questions, reference data)
   and is written **in the language you use in the session**.
   Right after a session resumes in a new container, or after `/clear`, there
   is nothing to fork until a turn has ended: then follow-up reads the
   transcript (`$.session.messages`, the newest ~600,000 characters, tool
   output cut short) and writes the handoff from it with `$.model.complete`, on
   the session's model. That call is not served from the prompt cache.
4. **Creates the new session** with `create_session`:

   | Inherited | How |
   |---|---|
   | Environment: variables, network, setup script | the current session's `environment_id` |
   | GitHub repository | `source_url` |
   | Branch | `source_revision` and `outcome_branch`: the new session clones that branch and pushes to it |
   | Model and permission mode | `create_session` inherits them by default |
   | Tags | the current ones, plus `follow-up-of:<previous-id>` |
   | Link to the previous session | in the system prompt: ID, URL and how to read it with `list_events` |
   | Handoff | as the first message |

5. **Renames the previous session** (optional):
   `My task` → `My task · part 1 → part 2`. The new one is
   `My task · part 2`, and so on with each follow-up.

By default the new session only sums up what it understood in a few lines and
waits for you.

### Where new sessions show up

<img src="assets/chain.svg" alt="Every part hangs from the first session" width="100%">

The server records every session created from another as its child, and the
apps show it nested under it; `create_session` cannot choose the parent, and
plugins cannot use the app's **Nest in** menu. Pick one of the layouts with
`nest_under` (shown with `part_word: parte` and `short_titles: on`):

**A — the first session is the group** (`first`, the default; nothing to do by hand)

```
My task · parte 1 → parte 4      ← your first session, with its conversation
 ├─ parte 2
 ├─ parte 3
 └─ parte 4
```

**B — a group session you make** (`group`; one gesture per chain)

1. Create an empty session named after the task (“My task”) and, with right
   click → **Nest in**, nest your working session in it. Being empty, the
   group has no context to lose; your session keeps its whole conversation.
2. From then on every follow-up asks the group, and the group creates the next
   part inside itself:

```
My task                          ← the group you made: no work in it
 ├─ parte 1 → parte 4            ← your first session, nested by you
 ├─ parte 2
 ├─ parte 3
 └─ parte 4
```

Without that gesture, `group` creates the new session under the current one
and says how to group them.

In both, the session that follows up writes the handoff and sends it to the
group (A: the chain's first session; B: the session it is nested in, as the
server records it). The group's mod takes the message before its model sees
it, checks with the server that the sender belongs to it, creates the next
part, and answers; the sender then shows the link and renames itself. If the
group does not answer within four minutes, “Create it under this session” or
`/follow-up here` creates the new session under the current one: a session
always goes under the one that creates it, so that part sits one level deeper
than the others. Follow-up says so and how to move it (right-click → Nest in →
the first session). If the group is archived, follow-up does not ask it: the
current session creates the part, and with `first` becomes the chain's first
session from then on. `previous`
nests each new session under the one it follows, a level deeper each time.

**Archiving parts.** Archive any part except the chain's first session: with
`first`, the other parts hang from it, so nothing moves. A part that another
part hangs from is different: it happens with “Create it under this session”,
`/follow-up here`, `previous`, or parts made while the first session was
archived. Archiving it takes the parts under it out of the nesting and out of
the group they were in. Follow-up cannot move a session under another one; only
the app can (right-click → Nest in), so nest those parts under the first
session before archiving, or archive them too.

**Using an archived first session again.** Unarchive it, then put its id in the
`follow-up-root:` tag of the session you follow up from (follow-up reads the
first session from that tag, not by walking the chain back). New parts then go
under it again. Parts made in the meantime stay where they are, and are
numbered after the part that asks (1.3.1).

## Using it

### The command

| Command | What it does |
|---|---|
| `/follow-up` | Starts the follow-up now. |
| `/follow-up here` | Starts it under this session instead of asking the first one. |
| `/follow-up options` | Opens the panel; where no app draws it, answers the same options as a text menu with the command for each value. |
| `/follow-up status` | Context, state, options, and connected apps (diagnostics). |
| `/follow-up mode manual\|warn\|intercept` | Sets the mode. |
| `/follow-up threshold 50\|60\|70\|75\|80\|85\|90` | Sets the warning threshold. |
| `/follow-up rename on\|off` | Rename the previous session or not. |
| `/follow-up effort session\|low\|medium\|high` | Effort used to write the handoff. |
| `/follow-up start wait\|continue` | What the new session does first. |
| `/follow-up stash on\|off` | Block on a pending `git stash` or not. |
| `/follow-up preview on\|off` | Show the handoff and ask before creating the new session, or not. |
| `/follow-up nest first\|group\|previous` | Where new sessions go (see above). |
| `/follow-up word part\|parte\|partie\|Teil\|deel` | The word in the titles. |
| `/follow-up short on\|off` | Titles “parte 2” instead of “My task · parte 2”. |
| `/follow-up reset` | Back to the plugin configuration. |

### The button and the panel

Where the app draws mods, a band shows above the prompt:

```
follow-up · context 42 %   [ New session ]  [ Options ]
```

**Options** opens a panel with the state, a **Create new session now** button,
a dropdown for the mode and one for each other option. On mobile the dropdowns
are drawn as rows of buttons.

Checked in the Claude desktop app on a cloud session: the band and the panel
with its dropdowns are drawn (29-11-2026).

> **If you do not see them:** one older cloud session, started from the mobile
> app and with the plugin installed while it was already running, never had an
> app connected (`/follow-up status` → “Connected apps: none”), so nothing was
> drawn there. Restarting Claude Code, or a new session, loads the plugin from
> the start. Everything also works through the command, and `/follow-up
> options` answers the options as a text menu where no app draws the panel.

### Reviewing the handoff first

With `/follow-up preview on` (or **Preview the handoff before creating** in the
panel), follow-up shows the handoff before it creates anything: in the
transcript and in the panel. Then it asks in Claude Code's own question dialog:
**Create it**, **Cancel**, or type under **Other** anything to add. What you
type goes into the handoff as a last section, “Notes from the user (binding)”.
Cancel, or closing the dialog, creates nothing and keeps the handoff (see
below). The handoff itself cannot be edited line by line: the mod API has no
multi-line text field.

### If the new session cannot be created

Once the handoff is written, a failure does not throw it away: when
`create_session` or `claude --bg` fails, or the first session of the chain does
not answer, the handoff is kept. `/follow-up` prints it after the error, the
transcript gets it as a line, and the panel shows it with a **Copy the handoff**
button. Paste it as the first message of a new session to carry on. (Copying
works in the terminal; where an app cannot copy yet, select the text in the
panel.)

## Sessions on your own computer (experimental)

On a local session (terminal, desktop app, Remote Control) there is no session
server, so the follow-up:

1. writes the handoff the same way;
2. starts the new session **in the background, in the same folder**, with
   `claude --bg --name "<title> · part N"`, the handoff as its first message,
   and the path of this session's transcript in its system prompt, so it can
   search it when the handoff misses a detail;
3. renames this session with `/rename` right after.

Since both sessions share the folder, nothing has to be pushed first: the git
checks only apply to cloud sessions. Open the new session with
`claude attach <id>` (printed by the follow-up) or from `claude agents`.

Not verified yet: whether such a background session shows in the desktop
app's or claude.ai's session list. If your PATH resolves a different Claude
Code install than the one you use, set the `claude_command` option.

## The three modes

| Mode | Command and button | Warning at the threshold | Vetoes automatic compaction |
|---|---|---|---|
| `manual` | yes | no | no |
| `warn` (default) | yes | yes, once each time the threshold is crossed | no |
| `intercept` | yes | yes | **yes**, in the main conversation |

The warning is a toast where an app is connected. Where none is, the mod leaves
Claude a note and Claude tells you in its next reply.

In `intercept` mode the mod **vetoes automatic compaction** (and its
precomputation) of the main conversation. Subagent compactions are left alone,
and a `/compact` you type still works.

> **Careful with `intercept`:** if you let the context fill up completely
> without following up, the next request may fail for being too long, since no
> compaction is left to save it. Follow up when you see the warning, or type
> `/compact` if you really want to compact.

## Options

Two layers. Underneath, the **plugin configuration** (`userConfig`), edited in
the plugin configuration menu or under `pluginConfigs` in settings. On top,
what you set from the **panel or `/follow-up`**, which overrides it field by
field and is kept in the mod's store (`$.store`).

| Option | Values | Default | What for |
|---|---|---|---|
| `mode` | `manual`, `warn`, `intercept` | `warn` | When it kicks in (see above). |
| `threshold` | `50` … `90` | `80` | % of context at which it warns: of the auto-compact threshold when Claude Code compacts before the end of the window (400k on a 1M model by default), else of the window. The band and `/follow-up status` say which, and the compaction window you chose with `/autocompact` when it differs (“40 % of auto-compact at 902k (1M chosen)”). Follow-up only reads that choice; it never changes it. |
| `rename_previous` | on / off | on | Appends “→ part N” to the previous session's title. |
| `handoff_effort` | `session`, `low`, `medium`, `high` | `session` | How hard the model thinks while writing the handoff. `session` makes the best use of the prompt cache; another level may rewrite the cache for the whole conversation once, which costs more. |
| `new_session_start` | `wait`, `continue` | `wait` | `wait`: the new session sums up and waits. `continue`: it carries on with the next steps. |
| `block_on_stash` | on / off | on | Treats a `git stash` as unpushed work (cloud sessions). |
| `nest_under` | `first`, `group`, `previous` | `first` | Where new sessions go (see above). |
| `part_word` | `part`, `parte`, `partie`, `Teil`, `deel` | `part` | The word in the titles. |
| `short_titles` | on / off | off | “parte 2” instead of “My task · parte 2”. |
| `preview_handoff` | on / off | off | Shows the handoff and asks before creating the new session (see below). Off, one press and no questions. |
| `claude_command` | a command | `claude` | Command that starts Claude Code, for the new session on a local computer. Plugin configuration only. |

## Install

This repository is a plugin marketplace (`session-follow-up`) holding one
plugin, `follow-up`. Pick **one** of the two ways below for a given computer,
so the plugin does not load twice.

### Recommended: add it to your claude.ai account (every session)

Plugins saved to your claude.ai account reach your sessions without installing
them again ([docs](https://claude.com/docs/plugins/overview)):

1. Open **[Customize → Plugins](https://claude.ai/customize/plugins)** in
   claude.ai or the Claude desktop app.
2. **Add → Add marketplace** and enter
   `LuisPuertollano/claude-code-session-follow-up`.
3. Turn on **Sync automatically** for it, so every new version pushed to
   `main` reaches your account.
4. Add the `follow-up` plugin from it.

Where it loads, per the
[docs](https://code.claude.com/docs/en/plugins/loading):

| Where | Synced plugins load? |
|---|---|
| Cloud sessions (claude.ai/code, apps) | ✅ when the session starts, but not in the sessions follow-up creates (see [Cloud sessions that follow-up creates](#cloud-sessions-that-follow-up-creates)) |
| Terminal sessions signed in with your claude.ai account | ✅ synced in the background at each start (`/reload-plugins` or a restart to load it in a running session) |
| Desktop-app local sessions and Remote Control | not documented; they run the local CLI, so most likely yes |

Synced plugins do not load when the credential comes from
`ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_OAUTH_TOKEN` or `apiKeyHelper`, when
`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set, in `--bare` or
`--safe-mode`, or when `syncClaudeAiPlugins` is `false`.

### Alternative: install it on one computer

At the prompt of a terminal session:

```
/plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

From a shell:

```
claude plugin install follow-up --marketplace LuisPuertollano/claude-code-session-follow-up
```

Auto-update is **off by default** for marketplaces other than the official
ones. Turn it on once: `/plugin` → **Marketplaces** → `session-follow-up` →
enable auto-update. Claude Code then checks within ten minutes of your first
message and loads new versions at the next launch
([docs](https://code.claude.com/docs/en/plugins/install)). A plugin installed
this way stays on that computer: it does not reach cloud sessions.

### Cloud sessions that follow-up creates

The sessions follow-up creates receive no plugin synced from your claude.ai
account: checked on 30-11-2026, where part 2 had an empty synced plugin folder
while part 1, opened from the desktop app, had `follow-up@synced`. Asked of
Anthropic through `/feedback` on 30-11-2026: that sessions created with
`create_session` get the account's synced plugins too, or that `create_session`
take a list of plugins. Until then, each cloud environment needs the two
settings below once. To load
follow-up in them, have the cloud environment fetch it before Claude starts
and name it in `CLAUDE_CODE_PLUGIN_DIRS`:

- **Setup script** of the environment (Settings of the environment):

  ```bash
  rm -rf /opt/follow-up
  git clone --depth 1 https://github.com/LuisPuertollano/claude-code-session-follow-up /opt/follow-up || true
  ```

- **Environment variable:** `CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up`

**If you also use model-router.** The same way loads the
[model-router](https://github.com/LuisPuertollano/claude-model-router) plugin
in the sessions follow-up creates. Add to the setup script, below follow-up's
lines, and keep them when you change it:

```bash
# model-router setup
rm -rf /opt/model-router
git clone --depth 1 https://github.com/LuisPuertollano/claude-model-router /opt/model-router || true
```

and list both folders in the variable, separated by `:`:
`CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up:/opt/model-router`. If one folder is
missing, the other still loads. The two plugins are installed separately; they
have no shared marketplace.

It then loads as `follow-up@inline`. Two things to know:

- **The folder copy wins.** In a session that also gets follow-up synced from
  your account, Claude Code loads the folder copy and leaves the synced one out
  (“follow-up@inline on this machine has the same name and takes precedence”),
  so syncing the marketplace does not update it.
- **The folder can be older than `main`.** A new session can start with a
  `/opt/follow-up` the setup script filled earlier: on 30-11-2026 a session
  created at 16:52 UTC had a clone made at 16:08, before the last merge. A
  resumed session keeps its disk and does not run the script again.
  Changing the script's text (for instance with a dated comment line) made
  the next new session clone the current version.

So from 0.4.9 the folder copy updates itself: at the start of a session, if its
folder is a clean clone of this repository and `main` has moved on, it
fast-forwards (`git fetch` + `git merge --ff-only`), shows a toast, and the new
version loads with the next session or reload. A folder with local changes, or
a clone of another repository, is left alone. `/follow-up status` says what it
did (“This copy: …”), which version is running and from where (“Running: …”),
and whether your account also has follow-up synced (“Account copy: …”). When the
account copy is newer than the one running, a toast says so at session start.

## Requirements and limits

- **Two ways to create the new session.** In a cloud session the follow-up
  uses the tools of the `claude-code-remote` server (`get_session`,
  `create_session`, `set_session_title`, `list_events`). Where that server is
  not reachable — a session on your own computer — it starts the new session
  with `claude --bg` in the same folder (see [Sessions on your own computer](#sessions-on-your-own-computer-experimental)). `/follow-up status` says
  which way this session uses.
- **Several repositories.** `create_session` takes a single `source_url`, so
  the new session starts with the first repository and is told to attach the
  others itself with `add_repo`.
- **The effort level is copied** to the new session (0.4.3). `create_session`
  refuses it in some contexts; then follow-up creates the session again
  without it, so the follow-up does not stop. The model and the permission
  mode are inherited.
- **The new session does not get your account's plugins.** A session that
  follow-up creates with `create_session` starts with no plugin synced from
  your claude.ai account, follow-up included, so `/follow-up` is not there to
  continue the chain. `create_session` has no field for plugins. To load
  follow-up in those sessions too, see
  [Cloud sessions that follow-up creates](#cloud-sessions-that-follow-up-creates).
- **Nesting depth.** The server reports a session lineage limit of 8. With
  `nest_under: first` every part is one level under the first, so a chain does
  not run into it; with `previous` it may stop after about 8 links (not
  verified).
- **What you set in the panel may not last** in the cloud: the mod's store
  lives in the container, which gets recycled. Use the plugin configuration
  for anything permanent.
- **The model writes the handoff** and can miss something. That is why the new
  session is told to read the previous one before assuming anything.
- **The follow-up waits for the current turn to finish**, so the handoff sees
  the whole conversation.
- **A session resumed in a new container may start without follow-up.** On
  30-11-2026 a part resumed in a new container had `CLAUDE_CODE_PLUGIN_DIRS`
  but no `/opt/follow-up` (“Path not found”): the setup script had not run
  there, so `/follow-up` did not exist. The mod cannot warn about it, since it
  is not loaded. To go on from such a session, ask Claude there for a handoff
  with the sections in the [guide](#what-happens-when-you-run-it), start a new
  session in the same environment and paste it; the new one loads follow-up
  again and can still read the old one.

## Development

```
claude plugin validate .
claude plugin test .
```

No credentials are needed for either; CI runs both on every push and pull
request.

| File | Contents |
|---|---|
| `.claude-plugin/plugin.json` | Manifest and options (`userConfig`). |
| `.claude-plugin/marketplace.json` | Makes this repository a marketplace. |
| `types/index.d.ts` | State contract (`$.state`) and option types. |
| `hooks/hooks.json` | Names the hooks module. |
| `hooks/register.tsx` | Hooks: start, connections, turns, compaction, `/follow-up`, band and panel; the follow-up flow. |
| `hooks/logic.ts` | Pure logic: options, command parsing, reading `get_session`, git checks, titles, handoff and `create_session` arguments. |
| `hooks/follow-up.test.tsx` | Tests. |
| `docs/` | This guide, the verification status, the website (`index.html`) and the images (`assets/`, drawn by `assets/src/make_assets.py`). |

Each change that reaches `main` bumps `version` in `plugin.json` and adds a line
to [CHANGELOG.md](../CHANGELOG.md).
