# Changelog

Every change that reaches `main` bumps `version` in `.claude-plugin/plugin.json`
and gets a line here, so installs with auto-update pick it up.

## 1.4.1

- The context label also names the compaction window chosen with
  `/autocompact` when it differs from where compaction runs: “50 % of
  auto-compact at 902k (1M chosen)”. Follow-up only reads that choice.

## 1.4.0

- The context percentage, and with it the warning threshold, is measured
  against the auto-compact threshold when Claude Code compacts before the end
  of the window (400k on a 1M model by default), else against the window.
  Before, 80 % of a 1M window came after compaction at 400k, so the warning
  never showed. The band, `/follow-up status`, the panel and the warning say
  what the percentage is of (“40 % of auto-compact at 400k”).

## 1.3.2

- The folder copy that updates itself from `main` no longer announces
  “updated 1.3.1 → 1.3.1; it loads with the next session” when the new commits
  do not change the version (documentation only): it updates silently and
  `/follow-up status` says it is up to date, with newer commits and no new
  version.

## 1.3.1

- The first session numbers a new part after the part that asks for it, not
  only after its own title and the parts it created itself. Parts made by
  other sessions (while the first one was archived, for example) no longer
  make it reuse a number: part 9 now gets part 10, not part 3.

## 1.3.0

- Optional preview of the handoff (`preview_handoff`, `/follow-up preview
  on|off`, or the panel), off by default: the handoff is shown in the
  transcript and the panel, then Claude Code's question dialog asks to create
  the session, cancel, or add notes under “Other”, which go into the handoff as
  “Notes from the user (binding)”. Cancelling keeps the handoff to paste.

## 1.2.0

- The handoff has two more fixed sections: **User corrections (binding)**,
  what the user corrected or said no to, which the new session must follow;
  and **Tried or rejected**, which replaces “What did not work” and adds the
  options turned down without trying them, each with the reason.

## 1.1.0

- A handoff written before the attempt failed is kept instead of thrown away:
  when `create_session` or `claude --bg` fails, or the first session of the
  chain does not answer, `/follow-up` prints it after the error, the transcript
  gets it, and the panel shows it with a **Copy the handoff** button.

## 1.0.0

- First release. The plugin works as in 0.4.12; what changes is around it:
  a shorter README with diagrams, a Spanish README and guide
  (`README.es.md`, `docs/es/guia.md`), the full guide in `docs/guide.md`, the
  verification status in `docs/verification.md`, and a website
  (https://luispuertollano.github.io/claude-code-session-follow-up/).

## 0.4.12

- When the first session of the chain is archived, `/follow-up` no longer sends
  it the request (an archived session takes no messages): this session creates
  the new part and becomes the chain's first one, so later parts go under it
  instead of one level deeper each time. With `nest group` and the group
  archived, the part is created under this session.

## 0.4.11

- `/follow-up status` says which version is running and from which folder
  (“Running: …”), not only what the folder copy did against `main`.
- It also says whether follow-up is synced from your claude.ai account in the
  same session, where the folder copy shadows it (“Account copy: …”); when the
  account copy is newer than the one running, a toast says so at session start.

## 0.4.10

- A new part was cloned from a leftover remote branch that held the same
  commit (an old `ccr-…`) instead of `main`. When the branch has no upstream,
  the default branch is now preferred whenever it holds HEAD; another branch
  that holds it is used only when the default branch does not.
- README: Verification status updated with the real checks of 30-11-2026 (a
  chain of six parts; the outcome branch, detached HEAD and handled-message
  fixes), and rows that had landed in the Development table moved back.

## 0.4.9

- A copy loaded from a folder (`CLAUDE_CODE_PLUGIN_DIRS=/opt/follow-up`) could
  be older than `main`: an environment handed a new session a folder its setup
  script had filled earlier, and that copy shadows the one synced from the
  account. At session start the copy now checks itself against `main`: a clean
  clone of this repository that is behind fast-forwards and says so; the new
  version loads with the next session or reload. `/follow-up status` shows the
  result.

## 0.4.8

- The new part continued on the branch the previous session's checkout was
  cloned from, not on the session's own branch: a part created from a session
  on `ccr-…` (its source) got `ccr-…` as its outcome branch and started with a
  detached HEAD. The new part's outcome branch is now the server's outcome
  branch of the previous session.
- A detached HEAD on a commit GitHub already has no longer blocks: the new
  session starts from that branch and continues on the session's branch. A
  detached HEAD on a commit GitHub does not have still blocks.
- A session woken for a follow-up message that the mod had already taken read
  an empty queue and said a message was lost. The model now reads a short note
  that the mod handled it, in place of the raw message.

## 0.4.7

- `/follow-up` failed with “Could not write the handoff (nothing-to-fork)”
  right after a cloud session resumed in a new container: until a turn has
  ended there there is nothing for `$.model.fork` to share. Follow-up now reads
  the transcript and writes the handoff from it with `$.model.complete` on the
  session's model. If even that is impossible, the error says to send any
  message and try again.

## 0.4.6

- `/follow-up here` (and “Create it under this session”) nests the new part
  under the current session, one level deeper than the others: a session always
  goes under the one that creates it. Follow-up now says so before you choose it
  (in the waiting and timeout messages) and after, with a note on how to move
  the part with right-click → Nest in. No note with `nest previous`.

## 0.4.5

- The first session refused every request with “The request did not come from
  a session of this chain”: the server now answers `get_session` about another
  session with its JSON inside an `<other-session …>` note, which follow-up
  could not read, so the requester looked unknown. Follow-up reads the JSON
  inside such a note.

## 0.4.4

- A first session (or group) that was asleep when a later part asked it to
  create the next one never saw the request: it waited in the notification
  queue, and the model read it with `ReadNotifications` instead of the mod. The
  mod now takes follow-up requests and answers out of that queue too (peer
  messages only, unescaped), and leaves every other notification to the model.

## 0.4.3

- The new session gets the effort level of the previous one. If the server
  refuses that field, follow-up creates the session once more without it, so
  the follow-up never stops over the effort level.
- Only one copy of follow-up loads in a session. A cloud session can get it
  twice: synced from the claude.ai account and from a folder the environment
  names in `CLAUDE_CODE_PLUGIN_DIRS`. The copy that loads first refuses the
  other.
- README: sessions created by follow-up (`create_session`) do not receive the
  plugins synced to the claude.ai account; how to load follow-up in them
  through the environment.

## 0.4.2

- After a pull request is squash-merged and GitHub deletes its branch, the
  session's branch is gone from GitHub and its last commit is not on `main`,
  only its content is. Follow-up blocked there; it now starts the new session
  from the default branch when that branch has the same content (same tree),
  whether or not the local branch tracks a remote one.

## 0.4.1

- A cloud clone can keep a local `origin/<branch>` ref for the session branch
  before GitHub has it. Follow-up trusted that ref, found the branch missing on
  GitHub and blocked with “1 unpushed item” although nothing was unpushed. It
  now asks GitHub's default branch in that case and goes on when it holds HEAD.

## 0.4.0

- Variant B, `nest_under: group`: you make an empty session as the group and
  nest your working session in it once (right click → Nest in); every
  follow-up then asks the session it is nested in (the parent the server
  reports) to create the next part inside it. Not nested yet, it creates the
  new session here and says how to group.
- `part_word` (`part`, `parte`, `partie`, `Teil`, `deel`) and `short_titles`
  (“parte 2” instead of “My task · parte 2”), with pickers in the panel and
  `/follow-up word …` and `/follow-up short on|off`.
- Titles of the previous session are now “… · part 1 → part 2”, in the chosen
  word, instead of “… → continued in part 2”.

## 0.3.1

- Fix: a fresh cloud session was still blocked (“branch … is not pushed”). Its
  clone keeps no remote-tracking branches, so `git branch -r --contains HEAD`
  found nothing. When that finds nothing, the mod now asks GitHub: it reads the
  default branch and its commit with `git ls-remote --symref origin HEAD`; if
  HEAD is that commit, or (after fetching it) an ancestor of it, nothing is
  unpushed and the new session starts from the default branch.

## 0.3.0

- Every part of a chain is now created by its first session, so they all sit
  one level under it, in order, instead of each one a level deeper. The session
  that follows up sends the handoff to the first one; its mod takes the message
  before the model sees it, checks with the server that the sender belongs to
  its chain, creates the new session, renames itself and answers.
- If the first session does not answer within four minutes, “Create it under
  this session” in the panel, or `/follow-up here`, creates it under the
  current one.
- New option `nest_under` (`first`, the default, or `previous`) and the
  commands `/follow-up here` and `/follow-up nest first|previous`.
- New sessions carry a `follow-up-root:<id>` tag besides `follow-up-of:<id>`.

## 0.2.4

- Fix: a session branch made from `origin/main` tracks `origin/main`, so 0.2.3
  took it as pushed and asked the new session to clone a branch GitHub did not
  have; the new session failed to start (“The requested branch or commit was
  not found”). A branch now counts as pushed only when it tracks the same
  branch on the remote; otherwise it is a fresh branch (starts from the remote
  branch that holds it) or unpushed work (blocks).
- Before creating the new session, the branch it will clone is checked on
  GitHub with `git ls-remote`; if it is not there, the follow-up blocks.

## 0.2.3

Fixes from the first press of the button in the desktop app:

- A session branch that is not on the remote yet but has no commits of its own
  (a remote branch already holds its HEAD, as with a fresh cloud session) no
  longer blocks: the new session starts from that remote branch (main or
  master first) and keeps working under the same branch name. A branch with
  commits no remote branch holds still blocks.
- Toasts no longer repeat “follow-up:”, which the app already shows.

## 0.2.2

- `/follow-up options` answers the options as a text menu, with each value and
  the command that sets it, where no app draws the panel (cloud sessions in the
  claude.ai apps).

## 0.2.1

Fixes found in the first real run of 0.2.0:

- Titles: a suffix written by `relevo` (“· parte 1 → continúa en parte 2”) or
  in other words (`part`, `parte`, `partie`, `Teil`, `deel`) is recognised
  instead of piling up; a second follow-up from the same session takes the
  next free part instead of repeating one.
- Git check: each session repository is looked for in the session root, under
  it and beside it. Before, a session whose root was not itself a repository
  passed without checking anything; now a main repository whose checkout is
  not found blocks the follow-up.
- Several repositories: the new session is told to attach the others itself
  with `add_repo`, instead of only being warned.

## 0.2.0

- Local sessions (terminal, desktop app, Remote Control): when the
  `claude-code-remote` server is not reachable, the new session starts with
  `claude --bg` in the same folder, knows where the previous transcript is,
  and this session is renamed with `/rename` right after. No push needed, since
  both share the folder.
- New option `claude_command` for the command that starts Claude Code.
- `/follow-up status` says whether the session server is reachable.
- README: install through the claude.ai account so the plugin reaches every
  session, and keeps itself up to date from `main`.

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
