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

## What happens when you run it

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
   preferences, what did not work, next steps, open questions, reference data)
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

The server records every session created from another as its child, and the
apps show it nested under it; `create_session` cannot choose the parent, and
plugins cannot use the app's **Nest in** menu. Pick one of two layouts with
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
| `threshold` | `50` … `90` | `80` | % of context at which it warns. |
| `rename_previous` | on / off | on | Appends “→ part N” to the previous session's title. |
| `handoff_effort` | `session`, `low`, `medium`, `high` | `session` | How hard the model thinks while writing the handoff. `session` makes the best use of the prompt cache; another level may rewrite the cache for the whole conversation once, which costs more. |
| `new_session_start` | `wait`, `continue` | `wait` | `wait`: the new session sums up and waits. `continue`: it carries on with the next steps. |
| `block_on_stash` | on / off | on | Treats a `git stash` as unpushed work (cloud sessions). |
| `nest_under` | `first`, `group`, `previous` | `first` | Where new sessions go (see above). |
| `part_word` | `part`, `parte`, `partie`, `Teil`, `deel` | `part` | The word in the titles. |
| `short_titles` | on / off | off | “parte 2” instead of “My task · parte 2”. |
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
| Cloud sessions (claude.ai/code, apps) | ✅ when the session starts, but not in the sessions follow-up creates (see below) |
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

It then loads as `follow-up@inline`. Two things to know:

- **The folder copy wins.** In a session that also gets follow-up synced from
  your account, Claude Code loads the folder copy and leaves the synced one out
  (“follow-up@inline on this machine has the same name and takes precedence”),
  so syncing the marketplace does not update it.
- **The folder can be older than `main`.** A new session can start with a
  `/opt/follow-up` the setup script filled earlier: on 30-11-2026 a session
  created at 16:52 UTC had a clone made at 16:08, before the last merge. A
  resumed session keeps its disk and does not run the script again.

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
  with `claude --bg` in the same folder (see below). `/follow-up status` says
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

## Verification status

| What | Status |
|---|---|
| Types (`tsc`) and `claude plugin validate` | ✅ pass |
| Tests with the simulated engine (`claude plugin test`): 89 cases | ✅ pass, also in CI |
| Real end-to-end follow-up from a cloud session | ✅ works (tested as `relevo`, the Spanish predecessor of this mod) |
| The “New session” button blocks on a branch not on GitHub, in the desktop app | ✅ checked (0.2.2); 0.2.3 lets a fresh branch with nothing of its own through |
| The “New session” button end to end in the desktop app, cloud session, 0.2.3 | ⚠️ “Chat session · part 2” was created and the previous one renamed, but the new session could not start: its branch was not on GitHub. Fixed in 0.2.4 and 0.3.1 |
| The “New session” button end to end in the desktop app, cloud session, 0.3.1 | ✅ part 2 created, started and received the handoff; part 1 renamed “… → part 2”; the band links to part 2 (29-11-2026) |
| A fresh branch not yet on GitHub, with nothing of its own (0.3.1) | ✅ the new session cloned the default branch at the same commit and keeps the branch as its outcome branch |
| A stale local `origin/<branch>` ref to a branch not on GitHub, HEAD on `main` (0.4.1) | ⏳ blocked wrongly in the desktop app on 0.4.0 (30-11-2026); the fix is tested with the simulated engine only |
| A branch squash-merged and deleted on GitHub, same content on `main` (0.4.2) | ⏳ would have blocked in this session on 0.4.1 (30-11-2026); the fix is tested with the simulated engine only |
| A branch with commits of its own that are not on the default branch | ⏳ not checked in a real session since 0.3.1 |
| Same environment, repository, branch and tags; nested in the same sidebar section; previous session renamed; new session sums up and waits | ✅ checked with `get_session` |
| Band and panel in the Claude desktop app on a cloud session | ✅ drawn, with the dropdowns (29-11-2026) |
| Band and panel in one older cloud session started from the mobile app | ❌ no app connected; cause not confirmed |
| Threshold warning as a note to Claude | ✅ received and passed on in a cloud session with no app connected (30-11-2026) |
| Every part created by the first session of the chain (0.3.0) | ✅ part 2 nested under the first session, with its parent and root tags, in a real session (29-11-2026); parts 3 and later tested with the simulated engine only |
| Variant B: a group you made creates every part (0.4.0) | ⏳ tested with the simulated engine only; that “Nest in” sets the parent the server reports is not checked |
| Sessions on your own computer: background session with `claude --bg` | ⏳ tested with the simulated engine only (0.2.0) |
| Synced through the claude.ai account into cloud and terminal sessions | ⏳ documented; to check after adding the marketplace |
| Synced plugins in a session follow-up creates | ❌ none: part 2 had no `follow-up@synced` while part 1, opened from the desktop app, had it (30-11-2026) |
| Loading follow-up from a folder in `CLAUDE_CODE_PLUGIN_DIRS` | ✅ a session created with `create_session` in an environment with the setup script and the variable started with `follow-up@inline` 0.4.3 and the `follow-up` command; a session with no repository in another environment so configured had the variable and `/opt/follow-up` at 0.4.5 (30-11-2026) |
| Only one copy loads when synced and `CLAUDE_CODE_PLUGIN_DIRS` both bring it (0.4.3) | ⏳ tested with the simulated engine only |
| A later part asks a first session that is asleep (0.4.4) | ❌ on 0.4.3 the request reached part 1's model through the notification queue and the follow-up failed (30-11-2026); the fix is tested with the simulated engine only |
| The first session reads the requester's record (0.4.5) | ❌ on 0.4.4 part 1 answered “The request did not come from a session of this chain”: `get_session` about another session comes wrapped in an `<other-session …>` note (30-11-2026); the fix is tested with the simulated engine only |
| The setup script when a session is resumed | ⚠️ part 1, resumed in a new container, had `CLAUDE_CODE_PLUGIN_DIRS` but no `/opt/follow-up` (“Path not found”, 30-11-2026): the script had not run there. A session created by follow-up that is resumed this way would start without the plugin |
| The new session gets the previous one's effort level, retried without it if refused (0.4.3) | ⏳ tested with the simulated engine only |
| Mobile app | ⚠️ not verified |
| `/follow-up` right after a cloud session resumed in a new container (0.4.7) | ⏳ failed on 0.4.6 with “Could not write the handoff (nothing-to-fork)” (30-11-2026); the transcript fallback is tested with the simulated engine only |
| A chain of six parts, each created by the first session, in another repository (`tests`, Default environment, 30-11-2026, 0.4.9) | ✅ parts 2 to 6 all nested under part 1, with the right `follow-up-of` and `follow-up-root` tags; every earlier part renamed “… → part N”; the witness word reached part 5 and part 6 intact |
| The part after one whose checkout is on its source branch (0.4.8) | ✅ on 0.4.6 part 3 got `ccr-…` as its outcome branch (30-11-2026); on 0.4.9 part 5's outcome branch was part 1's `claude/peaceful-volta-2vr1vk` |
| A detached HEAD on a commit GitHub holds (0.4.8) | ✅ part 5 started detached on `ccr-b7287e28-jsc0zz` (`cdfa762`); `/follow-up` on 0.4.9 did not block and created part 6 (30-11-2026) |
| The model's note for a follow-up message the mod handled (0.4.8) | ✅ on 0.4.6 parts 1 and 2 said a message had arrived empty; on 0.4.9 part 1 summed up “follow-up notice already handled, nothing to do” (30-11-2026) |
| A new session's `/opt/follow-up` older than `main` | ⚠️ seen on 30-11-2026: created 16:52 UTC with a clone from 16:08 (0.4.7, while `main` had 0.4.8); the synced 0.4.8 was shadowed by it. Again at 18:50 UTC: a Github-environment session got a 0.4.5 clone while `main` had 0.4.11. ✅ After a comment line was added to the setup script (changing its text), the next new Github session loaded 0.4.12 from `/opt/follow-up` (30-11-2026, 19:39 UTC). That the environment reuses an earlier setup result while the script text is unchanged is inferred, not documented |
| The folder copy updating itself (0.4.9) | ⏳ tested with the simulated engine only; the git steps (`fetch`, `merge --ff-only` on a depth-1 clone) checked by hand on a copy of `/opt/follow-up` (0.4.5 → 0.4.8) |
| Starting from the default branch rather than a leftover branch that also holds HEAD (0.4.10) | ⏳ parts were cloned from the old `ccr-b7287e28-jsc0zz` instead of `main` on 0.4.9 (30-11-2026); the fix is tested with the simulated engine only; whether it also avoids the detached HEAD is not known |
| `/follow-up status` shows the running version and a shadowed account copy (0.4.11) | ⏳ tested with the simulated engine only |
| A follow-up whose first session is archived (0.4.12) | ⚠️ on 0.4.11 part 3 of a chain whose parts 1 and 2 were archived created part 4 under itself, and part 4 kept the archived part 1 as its root (30-11-2026), so each later part would go one level deeper; the fix (this session becomes the first) is tested with the simulated engine only |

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

Each change that reaches `main` bumps `version` in `plugin.json` and adds a line
to [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
