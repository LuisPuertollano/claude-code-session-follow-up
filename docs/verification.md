# follow-up · Verification status

[Home](../README.md) · [Guide](guide.md) · [Changelog](../CHANGELOG.md)

What has been checked in a real session, and what only with the simulated
engine of `claude plugin test`. ✅ checked in a real session · ⏳ simulated
engine only · ⚠️ partly, or with a caveat · ❌ failed (the row says what fixed
it).

| What | Status |
|---|---|
| Types (`tsc`) and `claude plugin validate` | ✅ pass |
| Tests with the simulated engine (`claude plugin test`) | ✅ pass, also in CI |
| Real end-to-end follow-up from a cloud session | ✅ works (tested as `relevo`, the Spanish predecessor of this mod) |
| The “New session” button blocks on a branch not on GitHub, in the desktop app | ✅ checked (0.2.2); 0.2.3 lets a fresh branch with nothing of its own through |
| The “New session” button end to end in the desktop app, cloud session, 0.2.3 | ⚠️ “Chat session · part 2” was created and the previous one renamed, but the new session could not start: its branch was not on GitHub. Fixed in 0.2.4 and 0.3.1 |
| The “New session” button end to end in the desktop app, cloud session, 0.3.1 | ✅ part 2 created, started and received the handoff; part 1 renamed “… → part 2”; the band links to part 2 (29-11-2026) |
| A fresh branch not yet on GitHub, with nothing of its own (0.3.1) | ✅ the new session cloned the default branch at the same commit and keeps the branch as its outcome branch |
| A stale local `origin/<branch>` ref to a branch not on GitHub, HEAD on `main` (0.4.1) | ⏳ blocked wrongly in the desktop app on 0.4.0 (30-11-2026); the fix is tested with the simulated engine only |
| A branch squash-merged and deleted on GitHub, same content on `main` (0.4.2) | ⏳ would have blocked in this session on 0.4.1 (30-11-2026); the fix is tested with the simulated engine only. ✅ On 1.0.0, part 5 sat on `claude/stoic-dijkstra-yflvfm` after its PR was squash-merged and GitHub deleted the branch, the stale `origin/…` ref still there and the content the same as `main`: `/follow-up` did not block and created part 8 cloned from `main`, with that branch kept as its outcome branch (01-12-2026, 15:23 UTC) |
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
| A later part asks a first session that is idle (0.4.4) | ❌ on 0.4.3 the request reached part 1's model through the notification queue and the follow-up failed (30-11-2026). ✅ On 1.0.0, part 6 asked part 5 while part 5 was idle between turns: the mod handled the request (part 5's model only got the note “already handled, nothing to do”) and part 7 was created under part 5 (30-11-2026, 20:16 UTC). A first session whose container had been reclaimed was not part of this check |
| The first session reads the requester's record (0.4.5) | ❌ on 0.4.4 part 1 answered “The request did not come from a session of this chain”: `get_session` about another session comes wrapped in an `<other-session …>` note (30-11-2026). ✅ On 1.0.0 part 5 accepted part 6's request as one of its chain and created part 7 (30-11-2026, 20:16 UTC) |
| The setup script when a session is resumed | ⚠️ part 1, resumed in a new container, had `CLAUDE_CODE_PLUGIN_DIRS` but no `/opt/follow-up` (“Path not found”, 30-11-2026): the script had not run there. A session created by follow-up that is resumed this way would start without the plugin |
| The new session gets the previous one's effort level, retried without it if refused (0.4.3) | ⏳ tested with the simulated engine only |
| Mobile app | ⚠️ not verified |
| `/follow-up` right after a cloud session resumed in a new container (0.4.7) | ⏳ failed on 0.4.6 with “Could not write the handoff (nothing-to-fork)” (30-11-2026); the transcript fallback is tested with the simulated engine only. ✅ The transcript fallback worked in a real session on 1.0.0: part 5 logged “nothing to fork yet … writing the handoff from the transcript” and part 8 received a complete handoff (01-12-2026, 15:23 UTC). Why there was nothing to fork in a session with many ended turns is not known; that it happened right after a resume is not confirmed |
| A chain of six parts, each created by the first session, in another repository (`tests`, Default environment, 30-11-2026, 0.4.9) | ✅ parts 2 to 6 all nested under part 1, with the right `follow-up-of` and `follow-up-root` tags; every earlier part renamed “… → part N”; the witness word reached part 5 and part 6 intact |
| The part after one whose checkout is on its source branch (0.4.8) | ✅ on 0.4.6 part 3 got `ccr-…` as its outcome branch (30-11-2026); on 0.4.9 part 5's outcome branch was part 1's `claude/peaceful-volta-2vr1vk` |
| A detached HEAD on a commit GitHub holds (0.4.8) | ✅ part 5 started detached on `ccr-b7287e28-jsc0zz` (`cdfa762`); `/follow-up` on 0.4.9 did not block and created part 6 (30-11-2026) |
| The model's note for a follow-up message the mod handled (0.4.8) | ✅ on 0.4.6 parts 1 and 2 said a message had arrived empty; on 0.4.9 part 1 summed up “follow-up notice already handled, nothing to do” (30-11-2026) |
| A new session's `/opt/follow-up` older than `main` | ⚠️ seen on 30-11-2026: created 16:52 UTC with a clone from 16:08 (0.4.7, while `main` had 0.4.8); the synced 0.4.8 was shadowed by it. Again at 18:50 UTC: a Github-environment session got a 0.4.5 clone while `main` had 0.4.11. ✅ After a comment line was added to the setup script (changing its text), the next new Github session loaded 0.4.12 from `/opt/follow-up` (30-11-2026, 19:39 UTC). That the environment reuses an earlier setup result while the script text is unchanged is inferred, not documented. Seen again on 01-12-2026: part 8, created at 15:23 UTC in the Github environment, started with a 1.0.0 clone while `main` had 1.3.0 |
| The folder copy updating itself (0.4.9) | ✅ part 8 started with a 1.0.0 clone in `/opt/follow-up` and showed “follow-up: updated 1.0.0 → 1.3.0; it loads with the next session or reload” as a transcript line and a toast in the desktop app (01-12-2026, 15:23 UTC). That the updated copy then loads in the next session is not checked yet |
| Starting from the default branch rather than a leftover branch that also holds HEAD (0.4.10) | ⏳ parts were cloned from the old `ccr-b7287e28-jsc0zz` instead of `main` on 0.4.9 (30-11-2026); the fix is tested with the simulated engine only; whether it also avoids the detached HEAD is not known |
| `/follow-up status` shows the running version and a shadowed account copy (0.4.11) | ⏳ tested with the simulated engine only |
| A follow-up whose first session is archived (0.4.12) | ✅ on 0.4.11 part 3 of a chain whose parts 1 and 2 were archived created part 4 under itself, and part 4 kept the archived part 1 as its root, so each later part went one level deeper. On 1.0.0 (same code as 0.4.12) part 5, whose root tag still named the archived part 1, created part 6 under itself with `follow-up-root` set to part 5; `/follow-up` from part 6 then asked part 5, which created part 7 under itself, next to part 6 (30-11-2026). Parts already nested a level deeper are not moved: that is done by hand with Nest in |
| A handoff written before a failure is kept: printed, logged and in the panel with **Copy the handoff** (1.1.0) | ⏳ tested with the simulated engine only; copying from an app other than the terminal is not expected to work yet |
| The handoff's sections “User corrections (binding)” and “Tried or rejected” (1.2.0) | ⏳ the request is checked by a test; how a real model fills them is not checked yet |
| Previewing the handoff: create, cancel or add notes in the question dialog (1.3.0) | ⏳ tested with the simulated engine only; that the dialog opens from `/follow-up` and from the button in a cloud session in the apps is not checked |
| A part asked of a first session that was archived and unarchived is nested under it | ✅ part 1 was unarchived and part 8 retagged to it; part 9 asked it, and the new part got part 1 as parent, the `follow-up-root:` tag of part 1 and lineage depth 1 of 8 (01-12-2026, 15:36 UTC) |
| The first session numbers after the part that asks (1.3.1) | ⏳ on 1.3.0 the unarchived part 1, whose only child was part 2, named the part asked by part 9 “part 3” instead of “part 10” (01-12-2026, 15:36 UTC); the fix is tested with the simulated engine only |
| No update notice when `main` has commits without a new version (1.3.2) | ⏳ on 1.3.1 a documentation-only merge showed “follow-up: updated 1.3.1 → 1.3.1; it loads with the next session or reload” (01-12-2026); the fix is tested with the simulated engine only |
| The context measured against the auto-compact threshold (1.4.0) | ⏳ tested with the simulated engine only; that `$.session.usage({ breakdown: 'summary' })` reports the 400k threshold in a real session is not checked |
| The label names the chosen compaction window (1.4.1) | ⏳ tested with the simulated engine only; with “1M” chosen the engine reported an auto-compact threshold of 901 600 (02-12-2026, reported by the user); that `rawMaxTokens` is the chosen 1M in a real session is not checked |
| `CLAUDE_CODE_PLUGIN_DIRS` with two folders separated by `:` (follow-up and model-router) | ✅ checked in a real session by the model-router session, which reported that both load and that one still loads when the other folder is missing (02-12-2026); not checked from this repository's sessions |
