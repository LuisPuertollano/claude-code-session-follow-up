import { atom, read, update } from 'claude-code'
import type { EngineInterface, PluginRegisterInput, PluginRegisterResult, Register } from 'claude-code'

import type { Options, Phase } from '../types'
import {
  EFFORTS,
  HANDOFF_REQUEST,
  handoffFromTranscript,
  keptHandoff,
  REVIEW_OPTIONS,
  REVIEW_QUESTION,
  reviewed,
  transcriptText,
  HELP,
  MODES,
  MODE_DESCRIPTION,
  NESTS,
  NEST_DESCRIPTION,
  PART_WORD_CHOICES,
  SERVER,
  SESSION_URL,
  STARTS,
  THRESHOLDS,
  backgroundArgs,
  backgroundId,
  baseOptions,
  continuedTitle,
  contextFill,
  fillBasis,
  decodeQueued,
  decodeReply,
  decodeRequest,
  encodeReply,
  encodeRequest,
  createArgs,
  createdId,
  describeOptions,
  describePhase,
  folderName,
  gitReasons,
  jsonOf,
  merge,
  optionsMenu,
  partOf,
  partsInList,
  parseCommand,
  parseSymref,
  sameTrees,
  pickRemoteBranch,
  isDefaultName,
  sameBranch,
  readSession,
  repoCandidates,
  repoSlug,
  refusedEffort,
  rootOf,
  deeperNote,
  archivedTargetNote,
  handledNote,
  isOwnRepo,
  compareVersions,
  syncedNote,
  versionOf,
  secondCopy,
  textOf,
  thresholdNote,
  titles,
  withoutEffort,
} from './logic'
import type { CurrentSession, FollowUpReply, FollowUpRequest, GitState } from './logic'

type E = EngineInterface

const PANE = 'follow-up'
const SET_KEY = 'options-set'
/** Local session titles this mod set, by session id: a local session cannot read its own title. */
const TITLES_KEY = 'local-titles'

const IDLE: Phase = { kind: 'idle' }
const phase = atom({ plugin: 'follow-up', key: 'phase' } as const, IDLE, { shape: 'phase-1' })
const options = atom({ plugin: 'follow-up', key: 'options' } as const, baseOptions(), {
  shape: 'options-1',
})
const context = atom({ plugin: 'follow-up', key: 'context' } as const, null)
const working = atom({ plugin: 'follow-up', key: 'working' } as const, false)
const vetoed = atom({ plugin: 'follow-up', key: 'vetoed' } as const, false)

const RUNNING: readonly Phase['kind'][] = ['checking', 'writing', 'reviewing', 'creating', 'waiting']
/** How long to wait for the first session before offering to create the new one here. */
const WAIT_MS = 240_000

const noTrailingSlash = (p: string) => p.replace(/\/+$/, '')

// ── State and options ───────────────────────────────────────────────────────
// Every function that takes `$` is declared up here: that is how the validator reads it.

async function setPhase($: E, p: Phase): Promise<void> {
  await update($, phase, () => p)
}

/** The manifest's options, overridden field by field by what was set in the panel or with /follow-up. */
async function effective($: E, base: Options): Promise<Options> {
  return merge(base, await $.store.get(SET_KEY))
}

async function setOptions($: E, base: Options, change: Partial<Options>): Promise<Options> {
  const before = await $.store.get(SET_KEY)
  const previous = before && typeof before === 'object' ? before : {}
  await $.store.set(SET_KEY, { ...previous, ...change })
  const o = await effective($, base)
  await update($, options, () => o)
  return o
}

async function resetOptions($: E, base: Options): Promise<Options> {
  await $.store.delete(SET_KEY)
  await update($, options, () => base)
  return base
}

/** Opens the panel and says whether any app draws it. */
/** Opens the panel; where no app draws it, answers the options as a text menu instead. */
async function openPanel($: E): Promise<string> {
  const r = await $.ui.open({ id: PANE, title: 'Follow-up' })
  if (r.isPlaced) return 'Follow-up panel opened.'
  return optionsMenu(await read($, options))
}

// ── Git: what the new session would not see ────────────────────────────────

async function git($: E, folder: string, args: string[]) {
  return $.process.run(['git', ...args], { cwd: folder, timeoutMs: 20_000 })
}

async function readGit($: E, folder: string): Promise<GitState | undefined> {
  try {
    const inside = await git($, folder, ['rev-parse', '--is-inside-work-tree'])
    if (inside.exitCode !== 0 || inside.stdout.trim() !== 'true') {
      return { folder, isRepo: false, porcelain: '', branch: '', ahead: 0, stash: 0 }
    }
    const status = await git($, folder, ['status', '--porcelain'])
    const branch = await git($, folder, ['rev-parse', '--abbrev-ref', 'HEAD'])
    const upstream = await git($, folder, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}'])
    const stash = await git($, folder, ['stash', 'list'])
    const name = branch.stdout.trim()
    // A branch made from origin/main tracks origin/main: that is not this branch on the remote.
    const tracked = upstream.exitCode === 0 ? upstream.stdout.trim() : ''
    const tracks = tracked !== '' && sameBranch(tracked, name)
    const ahead = tracks ? await git($, folder, ['rev-list', '--count', '@{u}..HEAD']) : undefined
    const holders = tracks
      ? undefined
      : await git($, folder, ['branch', '-r', '--contains', 'HEAD', '--format=%(refname:short)'])
    return {
      folder,
      isRepo: true,
      porcelain: status.stdout,
      branch: name,
      upstream: tracks ? tracked : undefined,
      ahead: ahead?.exitCode === 0 ? Number(ahead.stdout.trim()) || 0 : 0,
      stash: stash.stdout.split('\n').filter(l => l.trim()).length,
      onRemote: tracks ? undefined : await startBranch($, folder, holders),
    }
  } catch {
    return undefined
  }
}

/**
 * The remote branch a new session should start from, for a branch with no upstream.
 * The default branch when it holds HEAD: a clone can keep a leftover branch of an
 * earlier session that holds it too (ccr-…), and starting from it is less clean.
 */
async function startBranch(
  $: E,
  folder: string,
  holders: { exitCode: number; stdout: string } | undefined,
): Promise<string | undefined> {
  const listed = holders?.exitCode === 0 ? pickRemoteBranch(holders.stdout.split('\n')) : undefined
  if (listed && isDefaultName(listed)) return listed
  return (await remoteHolder($, folder)) ?? listed
}

/**
 * Asks GitHub whether its default branch already holds HEAD. A cloud session's
 * clone keeps no remote-tracking branches, so `branch -r --contains` finds none.
 */
async function remoteHolder($: E, folder: string): Promise<string | undefined> {
  const sym = await git($, folder, ['ls-remote', '--symref', 'origin', 'HEAD'])
  const remote = sym.exitCode === 0 ? parseSymref(sym.stdout) : undefined
  if (!remote) return undefined
  const head = (await git($, folder, ['rev-parse', 'HEAD'])).stdout.trim()
  if (head === remote.sha) return remote.branch
  const shallow = (await git($, folder, ['rev-parse', '--is-shallow-repository'])).stdout.trim() === 'true'
  const fetched = await git($, folder, ['fetch', '--quiet', ...(shallow ? ['--depth=200'] : []), 'origin', remote.branch])
  if (fetched.exitCode !== 0) return undefined
  const held = await git($, folder, ['merge-base', '--is-ancestor', 'HEAD', 'FETCH_HEAD'])
  if (held.exitCode === 0) return remote.branch
  // A squash merge puts the same content on the default branch under a new commit.
  const trees = await git($, folder, ['rev-parse', 'HEAD^{tree}', 'FETCH_HEAD^{tree}'])
  return trees.exitCode === 0 && sameTrees(trees.stdout) ? remote.branch : undefined
}

async function checkGit(
  $: E,
  parent: CurrentSession,
  o: Options,
): Promise<{ reasons: string[]; branch?: string; sourceBranch?: string; notes: string[] }> {
  const root = noTrailingSlash(await $.session.root())
  const reasons: string[] = []
  const notes: string[] = []
  let branch: string | undefined
  let sourceBranch: string | undefined

  if (parent.repos.length === 0) {
    const g = await readGit($, root)
    if (g) reasons.push(...gitReasons(g, o.blockOnStash))
    return { reasons, branch: g?.isRepo && g.branch !== 'HEAD' ? g.branch : undefined, notes }
  }

  for (const [i, url] of parent.repos.entries()) {
    let found: GitState | undefined
    for (const folder of repoCandidates(root, url)) {
      const g = await readGit($, folder)
      if (g?.isRepo) {
        found = g
        break
      }
    }
    if (!found) {
      const msg = `Could not find the checkout of ${repoSlug(url)} near ${root}; cannot make sure it is pushed.`
      if (i === 0) reasons.push(msg)
      else notes.push(msg)
      continue
    }
    reasons.push(...gitReasons(found, o.blockOnStash))
    if (i === 0 && (found.branch === 'HEAD' || !found.branch) && found.onRemote) {
      // Detached on a commit GitHub has: start from that branch, keep the session's own.
      branch = parent.outcomeBranch ?? found.onRemote
      sourceBranch = found.onRemote
      notes.push(`${found.folder}: detached HEAD; the new session starts from “${found.onRemote}” and continues on “${branch}”.`)
    }
    if (i === 0 && found.branch && found.branch !== 'HEAD') {
      branch = found.branch
      if (!found.upstream && found.onRemote) sourceBranch = found.onRemote
      // The new session clones this from GitHub: make sure it is really there.
      let clone = sourceBranch ?? branch
      let there = await git($, found.folder, ['ls-remote', '--exit-code', '--heads', 'origin', clone])
      if (there.exitCode === 2) {
        // A local origin/<branch> ref can name a branch GitHub does not have: a cloud
        // clone makes one for the session branch before it is ever pushed, and GitHub
        // deletes a branch when its pull request is merged. Ask GitHub's default branch
        // instead: if it holds HEAD, or the same content after a squash merge, nothing is lost.
        const held = await remoteHolder($, found.folder)
        if (held) {
          sourceBranch = held
          clone = held
          there = await git($, found.folder, ['ls-remote', '--exit-code', '--heads', 'origin', clone])
        }
      }
      if (there.exitCode === 2) {
        reasons.push(`${found.folder}: branch “${clone}” is not on GitHub, so the new session could not start from it.`)
      }
    }
  }
  return { reasons, branch, sourceBranch, notes }
}

/** Part numbers already used by this session's follow-ups, so a new one does not repeat them. */
async function takenParts($: E): Promise<number[]> {
  try {
    const r = await $.mcp.call(SERVER, 'list_sessions', { children: true, limit: 100 })
    return r.isError ? [] : partsInList(jsonOf(r.content))
  } catch {
    return []
  }
}

// ── The follow-up ───────────────────────────────────────────────────────────

/**
 * Ends an attempt that created nothing. A handoff already written is kept, in the
 * phase (the panel shows it, with a button to copy it), the transcript and the answer.
 */
async function fail($: E, message: string, handoff?: string): Promise<string> {
  const kept = handoff?.trim() ? handoff : undefined
  await setPhase($, { kind: 'error', message, ...(kept ? { handoff: kept } : {}) })
  $.ui.toast(kept ? `${message} The handoff is kept: see Options.` : message)
  if (!kept) return `No new session was created. ${message}`
  $.ui.log(`follow-up · ${keptHandoff(kept)}`)
  return `No new session was created. ${message}\n\n${keptHandoff(kept)}`
}

/**
 * With preview on: shows the handoff (transcript and panel) and asks. Resolves to
 * the handoff to use, with any notes added, or undefined when the person cancelled.
 */
async function reviewHandoff($: E, handoff: string): Promise<string | undefined> {
  await setPhase($, { kind: 'reviewing', handoff })
  $.ui.log(`follow-up · the handoff, for you to review:\n\n${handoff.trim()}`)
  try {
    return reviewed(handoff, await $.ui.ask(REVIEW_QUESTION, { options: REVIEW_OPTIONS, header: 'follow-up' }))
  } catch {
    return undefined
  }
}

/** Puts a kept handoff on the clipboard of the surface whose button was pressed. */
async function copyHandoff($: E, text: string, surface: string): Promise<void> {
  const r = await $.ui.copy({ text, surface: surface as never })
  $.ui.toast(r.isCopied ? 'Handoff copied.' : 'Could not copy it here: select the text in the panel and copy it.')
}

/** What the last self-update did, for /follow-up status. */
let selfUpdated: string | undefined

/**
 * A copy loaded from a folder (CLAUDE_CODE_PLUGIN_DIRS) can be older than main: an
 * environment can hand a new session a folder its setup script filled earlier. When
 * the folder is a clean clone of this repository and main moved on, fast-forward it;
 * the new code loads with the next session or reload. Anything else leaves it alone.
 */
async function selfUpdate($: E): Promise<void> {
  const root = $.plugin.root
  const step = async (args: string[]) => {
    const r = await git($, root, args)
    return r.exitCode === 0 ? r.stdout.trim() : undefined
  }
  try {
    if ((await step(['rev-parse', '--show-toplevel'])) !== root.replace(/\/+$/, '')) return
    const origin = await step(['remote', 'get-url', 'origin'])
    if (!origin || !isOwnRepo(origin)) return
    if ((await step(['status', '--porcelain'])) !== '') {
      selfUpdated = `not updated: ${root} has local changes`
      return
    }
    if ((await step(['fetch', '-q', 'origin', 'main'])) === undefined) {
      selfUpdated = 'not updated: could not fetch main'
      return
    }
    const head = await step(['rev-parse', 'HEAD'])
    const tip = await step(['rev-parse', 'FETCH_HEAD'])
    if (!head || !tip || head === tip) {
      selfUpdated = 'up to date with main'
      return
    }
    const before = versionOf((await step(['show', 'HEAD:.claude-plugin/plugin.json'])) ?? '')
    if ((await step(['merge', '-q', '--ff-only', 'FETCH_HEAD'])) === undefined) {
      selfUpdated = 'not updated: main cannot be fast-forwarded onto this copy'
      return
    }
    const after = versionOf((await step(['show', 'HEAD:.claude-plugin/plugin.json'])) ?? '')
    if (before && before === after) {
      // Commits that do not change the plugin (documentation): nothing new to load, nothing to announce.
      selfUpdated = `up to date with main (${after}; newer commits without a new version)`
      return
    }
    selfUpdated = `updated ${before ?? '?'} → ${after ?? '?'}; it loads with the next session or reload`
    $.ui.log(`follow-up: ${selfUpdated}`)
    $.ui.toast(`follow-up ${selfUpdated}.`)
  } catch (err) {
    selfUpdated = `not updated: ${String(err)}`
  } finally {
    if (selfUpdated?.startsWith('not updated')) $.ui.log(`follow-up: ${selfUpdated}`)
  }
}

/** The version this copy had on disk when it loaded: the code that runs. */
let loadedVersion: string | undefined
/** A follow-up synced from the claude.ai account that this folder copy shadows. */
let accountCopy: string | undefined

async function readVersion($: E, folder: string): Promise<string | undefined> {
  try {
    const text = await $.fs.read(`${folder}/.claude-plugin/plugin.json`)
    return typeof text === 'string' ? versionOf(text) : undefined
  } catch {
    return undefined
  }
}

/**
 * The version of a follow-up synced from the account, when this copy is another one
 * (a folder in CLAUDE_CODE_PLUGIN_DIRS shadows it). Synced plugins sit under
 * <config dir>/plugins/synced/<account>/<plugin>/.
 */
async function syncedVersion($: E): Promise<string | undefined> {
  try {
    const dir = await $.process.run(['sh', '-c', 'printf %s "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"'], { timeoutMs: 5_000 })
    const base = `${dir.stdout.trim()}/plugins/synced`
    if (dir.exitCode !== 0 || !(await $.fs.exists(base))) return undefined
    for (const account of await $.fs.list(base)) {
      if (account.kind !== 'dir' && !account.isLink) continue
      for (const plugin of await $.fs.list(`${base}/${account.name}`)) {
        const folder = `${base}/${account.name}/${plugin.name}`
        if ((plugin.kind !== 'dir' && !plugin.isLink) || folder === $.plugin.root) continue
        try {
          const text = await $.fs.read(`${folder}/.claude-plugin/plugin.json`)
          const manifest = typeof text === 'string' ? (JSON.parse(text) as { name?: unknown; version?: unknown }) : {}
          if (manifest.name === $.plugin.name && typeof manifest.version === 'string') return manifest.version
        } catch {
          // not a plugin folder
        }
      }
    }
  } catch {
    // no synced plugins here
  }
  return undefined
}

/** Notes which version runs and whether a newer one from the account is shadowed. */
async function checkCopies($: E): Promise<void> {
  loadedVersion = await readVersion($, $.plugin.root)
  const synced = await syncedVersion($)
  accountCopy = syncedNote(loadedVersion, synced)
  if (synced && loadedVersion && compareVersions(synced, loadedVersion) > 0) {
    $.ui.log(`follow-up: ${accountCopy}`)
    $.ui.toast(`follow-up ${loadedVersion} is running; your account has ${synced}.`)
  }
}

/** Model for the handoff when there is nothing to fork and the session's own is unknown. */
const FALLBACK_MODEL = 'opus'

/**
 * The handoff: a fork of the main thread, which shares its prompt cache. With nothing
 * to fork (a session just resumed in a new container, before any turn has ended, or
 * after /clear), the transcript is read and sent in one completion instead.
 */
async function writeHandoff($: E, o: Options, model?: string) {
  const effort = o.handoffEffort === 'session' ? {} : { effort: o.handoffEffort }
  const forked = await $.model.fork({ prompt: HANDOFF_REQUEST, ...effort })
  if (forked.isAnswered || forked.reason !== 'nothing-to-fork') return forked
  const messages = await $.session.messages()
  if ('deny' in messages || messages.length === 0) return forked
  const transcript = transcriptText(messages)
  $.ui.log('follow-up: nothing to fork yet (no turn has ended here); writing the handoff from the transcript.')
  return $.model.complete({
    model: model ?? FALLBACK_MODEL,
    prompt: handoffFromTranscript(transcript),
    maxTokens: 16000,
    ...effort,
  })
}

async function followUp($: E, base: Options, here = false): Promise<string> {
  const now = await read($, phase)
  if (RUNNING.includes(now.kind) && !(here && now.kind === 'waiting')) return 'A follow-up is already running.'
  if (await read($, working)) {
    const m = 'Wait for the current turn to finish: the handoff has to see the whole conversation.'
    $.ui.toast(m)
    return m
  }

  const o = await effective($, base)
  await setPhase($, { kind: 'checking' })
  /** The handoff once written, so a later failure does not lose it. */
  let written: string | undefined

  try {
    // 1. The current session, as the server sees it.
    let answer
    try {
      answer = await $.mcp.call(SERVER, 'get_session', {})
    } catch {
      // No session server: a session on your own computer.
      return await followUpLocal($, o)
    }
    if (answer.isError) return await fail($, `get_session failed: ${textOf(answer.content).slice(0, 400)}`)
    const read_ = readSession(jsonOf(answer.content))
    if (!read_) return await fail($, 'get_session did not return this session’s id.')

    // 2. Nothing unpushed: the new session starts from a clean clone.
    const checked = await checkGit($, read_, o)
    if (read_.unpushed && checked.reasons.length === 0) {
      checked.reasons.push('The server flags this session as having unpushed work.')
    }
    if (checked.reasons.length > 0) {
      await setPhase($, { kind: 'blocked', reasons: checked.reasons })
      $.ui.toast('Blocked: there is unpushed work. Push it and try again.')
      return [
        'Follow-up blocked: the new session starts from a clean clone and would not see this:',
        ...checked.reasons.map(r => `- ${r}`),
        'Commit and push (or discard the changes) and try again.',
      ].join('\n')
    }
    const parent: CurrentSession = {
      ...read_,
      branch: checked.branch ?? read_.branch,
      sourceBranch: checked.sourceBranch,
    }

    // 3. The handoff: a side question about this conversation that leaves it untouched.
    await setPhase($, { kind: 'writing' })
    const handoff = await writeHandoff($, o, read_.model)
    if (!handoff.isAnswered) {
      const detail = 'status' in handoff && handoff.status ? ` ${handoff.status}` : ''
      return await fail(
        $,
        `Could not write the handoff (${handoff.reason}${detail}).${handoff.reason === 'nothing-to-fork' ? ' Send any message, let the turn end, and try again.' : ''}`,
      )
    }
    if (!handoff.text.trim()) return await fail($, 'The handoff came back empty.')
    written = handoff.text
    if (o.previewHandoff) {
      const ok = await reviewHandoff($, written)
      if (ok === undefined) return await fail($, 'Cancelled at the handoff review.', written)
      written = ok
    }

    // 4. Under the first session of the chain: it creates the new one and answers.
    let rootId = rootOf(parent)
    // first: the chain's first session; group: the session you nested this one in.
    let target = o.nestUnder === 'first' ? rootId : o.nestUnder === 'group' ? parent.parentId : undefined
    // An archived session takes no messages: this one creates the part, and with
    // nest first becomes the chain's first session, so the parts stop going deeper.
    if (!here && target && target !== parent.id && (await sessionById($, target))?.archived) {
      const nowFirst = o.nestUnder === 'first'
      checked.notes.push(archivedTargetNote(target, nowFirst))
      if (nowFirst) rootId = parent.id
      target = parent.id
    }
    if (o.nestUnder === 'group' && !parent.parentId) {
      checked.notes.push(
        'To group the parts: create an empty session named after the task, nest this one in it (right click → Nest in), and follow up again; the group then creates every part.',
      )
    }
    if (!here && target && target !== parent.id) {
      const asked = await askRoot($, parent, target, written, o.newSessionStart)
      if (asked) return asked
      checked.notes.push('The first session could not be reached, so this session created the new one itself.')
    }

    // 5. Or here: same environment, repository and branch, linked to this one.
    await setPhase($, { kind: 'creating' })
    const t = titles(parent.title, await takenParts($), o.partWord, o.shortTitles)
    const data = { parent, handoff: written, start: o.newSessionStart, part: t.part, rootId: rootId ?? parent.id }
    const created = await createSession($, createArgs(data, t.child))
    if (created.isError) return await fail($, `create_session failed: ${textOf(created.content).slice(0, 400)}`, written)
    const id = createdId(jsonOf(created.content), textOf(created.content), parent.id)
    if (!id) {
      return await fail(
        $,
        'The session may have been created, but its id is not in the answer. Check your session list before trying again.',
        written,
      )
    }
    const child = { id, title: t.child, url: `${SESSION_URL}${id}` }

    const notes = [...checked.notes]
    const deeper = deeperNote(parent.id, target)
    if (deeper) notes.push(deeper)
    if (parent.repos.length > 1) {
      notes.push(
        `The new session starts with ${repoSlug(parent.repos[0] ?? '')} and attaches the others itself: ${parent.repos.slice(1).map(repoSlug).join(', ')}.`,
      )
    }
    if (parent.repos.length === 0) notes.push('This session has no repository, so the new one has none either.')

    // 6. This session's title says where the work continues.
    if (o.renamePrevious) {
      try {
        const r = await $.mcp.call(SERVER, 'set_session_title', { session_id: parent.id, title: t.parent })
        if (r.isError) notes.push(`Could not rename this session: ${textOf(r.content).slice(0, 200)}`)
      } catch (err) {
        notes.push(`Could not rename this session: ${String(err)}`)
      }
    }

    await setPhase($, { kind: 'done', child, notes })
    $.ui.log(`follow-up · continued in “${child.title}”: ${child.url}`)
    $.ui.toast(`New session created: ${child.title}`)
    return [
      `New session created: “${child.title}”`,
      child.url,
      'This session stays as it is, not compacted; the new one knows how to read it.',
      ...notes.map(n => `Note: ${n}`),
    ].join('\n')
  } catch (err) {
    return await fail($, `Unexpected error: ${String(err)}`, written)
  }
}

/** Renames this local session with /rename once the running command has finished. */
function renameLater($: E, title: string): void {
  $.clock.after(500, () => {
    void $.command.run({ command: 'rename', args: title } as never).catch(() => {
      $.ui.log(`follow-up: could not rename this session to “${title}”; use /rename.`)
    })
  })
}

/** Runs `claude --bg …`; on Windows a bare `claude` may be a `.cmd` shim, so that is tried too. */
async function startBackground($: E, argv: string[], cwd: string) {
  try {
    return await $.process.run(argv, { cwd, timeoutMs: 120_000 })
  } catch (err) {
    const { platform } = await $.session.info()
    const first = argv[0] ?? 'claude'
    if (platform !== 'windows' || first.endsWith('.cmd')) throw err
    return await $.process.run([`${first}.cmd`, ...argv.slice(1)], { cwd, timeoutMs: 120_000 })
  }
}

/**
 * A session on your own computer: the new one is a background session in the
 * same folder. It shares the folder, so nothing has to be pushed first.
 */
async function followUpLocal($: E, o: Options): Promise<string> {
  await setPhase($, { kind: 'writing' })
  const handoff = await writeHandoff($, o)
  if (!handoff.isAnswered) {
    const detail = 'status' in handoff && handoff.status ? ` ${handoff.status}` : ''
    return await fail(
        $,
        `Could not write the handoff (${handoff.reason}${detail}).${handoff.reason === 'nothing-to-fork' ? ' Send any message, let the turn end, and try again.' : ''}`,
      )
  }
  if (!handoff.text.trim()) return await fail($, 'The handoff came back empty.')
  let text = handoff.text
  if (o.previewHandoff) {
    const ok = await reviewHandoff($, text)
    if (ok === undefined) return await fail($, 'Cancelled at the handoff review.', text)
    text = ok
  }

  await setPhase($, { kind: 'creating' })
  const root = await $.session.root()
  const id = await $.session.id()
  const { transcriptPath } = await $.session.info()
  const stored = await $.store.get(TITLES_KEY)
  const known: Record<string, string> = stored && typeof stored === 'object' ? (stored as Record<string, string>) : {}
  const t = titles(known[id] ?? folderName(root))
  const data = { parentId: id, transcriptPath, handoff: text, start: o.newSessionStart, part: t.part }

  let run
  try {
    run = await startBackground($, backgroundArgs(o.claudeCommand, t.child, data), root)
  } catch (err) {
    return await fail($, `Could not start “${o.claudeCommand} --bg” here: ${String(err)}`, text)
  }
  if (run.exitCode !== 0) {
    return await fail($, `“${o.claudeCommand} --bg” failed: ${(run.stderr || run.stdout).trim().slice(0, 400)}`, text)
  }
  const childId = backgroundId(`${run.stdout}\n${run.stderr}`)
  const notes: string[] = []
  if (!childId) notes.push(`Could not read the new session's id; \`claude agents\` lists it. Output: ${run.stdout.trim().slice(0, 200)}`)

  await $.store.set(TITLES_KEY, { ...known, [id]: t.parent, ...(childId ? { [childId]: t.child } : {}) })
  // A command cannot run another while it holds the turn: rename right after.
  if (o.renamePrevious) renameLater($, t.parent)

  const child = { id: childId ?? '?', title: t.child, local: true }
  await setPhase($, { kind: 'done', child, notes })
  $.ui.log(`follow-up · continued in “${child.title}” (background session ${child.id})`)
  $.ui.toast(`New session created: ${child.title}`)
  return [
    `New local session created in the background: “${child.title}”`,
    childId ? `Open it with: claude attach ${childId}   (or \`claude agents\`)` : 'Open it from `claude agents`.',
    'This session stays as it is, not compacted; the new one knows where its transcript is.',
    ...notes.map(n => `Note: ${n}`),
  ].join('\n')
}

// ── The chain: the first session creates every part ────────────────────────

/** Sends the request to the first session; undefined when it cannot be sent. */
async function askRoot(
  $: E,
  parent: CurrentSession,
  rootId: string,
  handoff: string,
  start: Options['newSessionStart'],
): Promise<string | undefined> {
  const requestId = `${parent.id}:${await $.clock.now()}`
  const request: FollowUpRequest = { v: 1, requestId, rootId, requester: parent, handoff, start }
  try {
    const r = await $.mcp.call(SERVER, 'send_message', { session_id: rootId, message: encodeRequest(request) })
    if (r.isError) return undefined
  } catch {
    return undefined
  }
  await setPhase($, { kind: 'waiting', rootId, requestId, handoff })
  $.clock.after(WAIT_MS, () => {
    void giveUp($, requestId)
  })
  $.ui.toast('Asked the first session to create the next part.')
  return [
    `Asked the first session of this chain (${SESSION_URL}${rootId}) to create the next part under it.`,
    'It appears in a moment. If it has not after a few minutes, /follow-up here creates it under this session instead: one level deeper, to move by hand (right-click → Nest in) or to leave there.',
  ].join('\n')
}

async function giveUp($: E, requestId: string): Promise<void> {
  const p = await read($, phase)
  if (p.kind !== 'waiting' || p.requestId !== requestId) return
  await fail(
    $,
    'The first session did not answer. Wake it (open it) and try again, or use “Create it under this session” or /follow-up here: the new part then sits one level deeper.',
    p.handoff,
  )
}

/** Answers the session that asked; a lost answer leaves it to time out. */
async function sendReply($: E, to: string, from: string, body: FollowUpReply): Promise<void> {
  try {
    await $.mcp.call(SERVER, 'send_message', { session_id: to, message: encodeReply(from, body) })
  } catch {
    $.ui.log(`follow-up: could not answer ${to}`)
  }
}

/** The session the server describes: by id, or this one when none is given. */
async function sessionById($: E, id?: string): Promise<CurrentSession | undefined> {
  try {
    const r = await $.mcp.call(SERVER, 'get_session', id ? { session_id: id } : {})
    return r.isError ? undefined : readSession(jsonOf(r.content))
  } catch {
    return undefined
  }
}

/** In the first session: create the next part for a session of its own chain, and answer it. */
async function handleRequest($: E, base: Options, req: FollowUpRequest): Promise<void> {
  const me = await sessionById($)
  const from = me?.id ?? req.rootId
  const refuse = (message: string) =>
    sendReply($, req.requester.id, from, { v: 1, requestId: req.requestId, ok: false, message })

  if (!me || me.id !== req.rootId) return refuse('That session is not the first one of the chain.')

  // Trust the server about the requester, not the message.
  const requester = await sessionById($, req.requester.id)
  if (!requester || (rootOf(requester) !== me.id && requester.parentId !== me.id)) {
    $.ui.log(`follow-up: refused a request from ${req.requester.id}, not a session of this chain`)
    return refuse('The request did not come from a session of this chain.')
  }

  const o = await effective($, base)
  // The requester's own part counts too: parts this session did not create
  // (made while it was archived, or by an earlier first session) are not its children.
  const asking = partOf(requester.title)
  const taken = [...(await takenParts($)), ...(asking === undefined ? [] : [asking])]
  const t = titles(me.title, taken, o.partWord, o.shortTitles)
  const parent: CurrentSession = {
    ...req.requester,
    id: requester.id,
    title: requester.title,
    environment: requester.environment,
    repos: requester.repos,
    tags: requester.tags,
    effort: requester.effort,
  }
  const data = { parent, handoff: req.handoff, start: req.start, part: t.part, rootId: me.id }
  let created
  try {
    created = await createSession($, createArgs(data, t.child))
  } catch (err) {
    return refuse(`create_session failed: ${String(err)}`)
  }
  if (created.isError) return refuse(`create_session failed: ${textOf(created.content).slice(0, 300)}`)
  const id = createdId(jsonOf(created.content), textOf(created.content), me.id)
  if (!id) return refuse('The session may have been created, but its id is not in the answer.')
  const child = { id, title: t.child, url: `${SESSION_URL}${id}` }

  if (o.renamePrevious) {
    try {
      await $.mcp.call(SERVER, 'set_session_title', { session_id: me.id, title: t.parent })
    } catch {
      // the title is a nicety
    }
  }
  $.ui.log(`follow-up · created “${child.title}” for “${requester.title}”: ${child.url}`)
  await sendReply($, requester.id, me.id, {
    v: 1,
    requestId: req.requestId,
    ok: true,
    child,
    part: t.part,
    rootTitle: me.title,
  })
}

/** In the session that asked: the first session's answer. */
async function handleReply($: E, base: Options, answer: FollowUpReply): Promise<void> {
  if (!answer.ok) {
    const p = await read($, phase)
    await fail(
      $,
      `The first session could not create it: ${answer.message} Use /follow-up here to create it under this session.`,
      p.kind === 'waiting' ? p.handoff : undefined,
    )
    return
  }
  const notes = [`Created by the first session of the chain, “${answer.rootTitle}”.`]
  const o = await effective($, base)
  if (o.renamePrevious) {
    const me = await sessionById($)
    if (me) {
      try {
        await $.mcp.call(SERVER, 'set_session_title', { session_id: me.id, title: continuedTitle(me.title, answer.part, o.partWord, o.shortTitles) })
      } catch (err) {
        notes.push(`Could not rename this session: ${String(err)}`)
      }
    }
  }
  await setPhase($, { kind: 'done', child: answer.child, notes })
  $.ui.log(`follow-up · continued in “${answer.child.title}”: ${answer.child.url ?? ''}`)
  $.ui.toast(`New session created: ${answer.child.title}`)
}

/** What the context percentage is measured against, for labels; undefined until measured. */
let contextBasis: string | undefined

/**
 * The context used, as a percentage of the auto-compact threshold when Claude
 * Code compacts before the end of the window, else of the window.
 */
async function readContext($: E): Promise<number | null> {
  try {
    let usage
    try {
      // A local estimate (no API call), only for the auto-compact threshold.
      usage = await $.session.usage({ breakdown: 'summary' })
    } catch {
      usage = await $.session.usage()
    }
    const { tokens, window, breakdown } = usage.context
    const autoCompact = breakdown?.isAutoCompactEnabled ? breakdown.autoCompactThreshold : undefined
    // rawMaxTokens: the compaction window as chosen (/autocompact), or the model's limit.
    const fill = contextFill(tokens, window, autoCompact, breakdown?.rawMaxTokens)
    const p = fill ? fill.percent : (usage.context.percent ?? null)
    contextBasis = fill ? fillBasis(fill) : undefined
    await update($, context, () => p)
    return p
  } catch {
    return null
  }
}

/** “40 % of auto-compact at 400k”, or “40 %” before the basis is known. */
const ofBasis = (c: number): string => (contextBasis ? `${c} % ${contextBasis}` : `${c} %`)

/**
 * The threshold warning. With an app that draws the mod, a toast. With none
 * connected, a note Claude reads and passes on in its next reply.
 */
async function warnThreshold($: E, p: number): Promise<void> {
  const surfaces = await $.session.surfaces()
  if (surfaces.length > 0) {
    $.ui.toast(`Context at ${ofBasis(p)}. Press “New session” or type /follow-up to continue without compacting this one.`)
    return
  }
  try {
    await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: thresholdNote(p, contextBasis) }] } })
  } catch {
    // no note: the warning stays in /follow-up status
  }
}

// ── The hooks ───────────────────────────────────────────────────────────────

type Queued = { notification_id: string; origin: string; queued_at: string; content: string; arrived_at?: string }

/**
 * Handles the follow-up messages among queued notifications and returns the rest.
 * Only the server's own send_message origin counts; handleRequest checks the
 * requester with the server as well.
 */
async function takeFromQueue($: E, base: Options, queued: readonly Queued[]): Promise<Queued[]> {
  const rest: Queued[] = []
  for (const n of queued) {
    const found = n.origin === 'mcp_send_message' ? decodeQueued(n.content) : undefined
    if (!found) {
      rest.push(n)
    } else if ('request' in found) {
      await handleRequest($, base, found.request)
      rest.push({ ...n, content: handledNote(`a request from ${found.request.requester.id} to create the next part`) })
    } else {
      await handleReply($, base, found.reply)
      rest.push({ ...n, content: handledNote('the answer about the new part') })
    }
  }
  return rest
}

/** create_session; once more without the effort level when the server refuses that field alone. */
async function createSession($: E, args: Record<string, unknown>) {
  const created = await $.mcp.call(SERVER, 'create_session', args)
  if (created.isError && 'effort' in args && refusedEffort(textOf(created.content))) {
    $.ui.log('follow-up: create_session refused the effort level; creating the session without it')
    return await $.mcp.call(SERVER, 'create_session', withoutEffort(args))
  }
  return created
}

/** Keeps a second copy of follow-up out of the session: the one loaded first stays. */
async function oneCopy(
  $: E,
  e: PluginRegisterInput,
  next: (e: PluginRegisterInput) => Promise<PluginRegisterResult>,
): Promise<PluginRegisterResult> {
  const why = secondCopy({ name: $.plugin.name, root: $.plugin.root }, e)
  if (why) {
    $.ui.log(`follow-up: ${why}`)
    return { refuse: why }
  }
  return next(e)
}

export const register: Register = (on, opts) => {
  const base = baseOptions(opts as Record<string, unknown>)
  // To warn once each time the threshold is crossed.
  let warned = false
  // Diagnostics: which apps asked to draw the band, and which connected, since the mod loaded.
  const bandAskedBy: string[] = []
  const connections: string[] = []

  // Synced from the account and named by the environment as well: only one copy loads.
  on('plugin.register', oneCopy)

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'follow-up',
      description: 'Continue in a new session without compacting this one (options, status, mode…)',
      argumentHint: '[options | status | mode … | threshold … | reset]',
    })
    const o = await effective($, base)
    await update($, options, () => o)
    // A follow-up left half-way by an earlier load of the mod is not running any more.
    await update($, phase, p => (RUNNING.includes(p.kind) ? IDLE : p))
    await readContext($)
    // In the background: the session starts without waiting for the network.
    void checkCopies($)
      .catch(() => undefined)
      .then(() => selfUpdate($))
      .catch(() => undefined)
    return next(e)
  })

  // Requests and answers between the sessions of a chain, taken before the model sees them.
  on('session.receive', async ($, e, next) => {
    // Handled here; the model gets a short note, not the raw message. The session is
    // woken for the delivery anyway, and with nothing to read it reports a lost message.
    const req = decodeRequest(e.text)
    if (req) {
      await handleRequest($, base, req)
      return next({ ...e, text: handledNote(`a request from ${req.requester.id} to create the next part`) })
    }
    const answer = decodeReply(e.text)
    if (answer) {
      await handleReply($, base, answer)
      return next({ ...e, text: handledNote('the answer about the new part') })
    }
    return next(e)
  })

  // A session asleep when a request or answer arrives reads it from the queue later.
  on('tool.call', { tool: 'ReadNotifications' }, async ($, e, next) => {
    const r = await next(e)
    if (r.deny !== undefined || r.isError) return r
    const all = r.result.notifications
    const rest = await takeFromQueue($, base, all)
    return rest.every((n, i) => n === all[i]) ? r : { result: { ...r.result, notifications: rest } }
  })

  on('session.attach', async ($, e, next) => {
    connections.push(`${e.surface} (${e.clientId})`)
    return next(e)
  })

  on('session.detach', async ($, e, next) => {
    connections.push('disconnected')
    return next(e)
  })

  // ── Context and turns ─────────────────────────────────────────────────────

  on('turn.start', async ($, e, next) => {
    await update($, working, () => true)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    await update($, working, () => false)
    const p = await readContext($)
    const o = await read($, options)
    if (p === null || p < o.threshold) {
      warned = false
    } else if (o.mode !== 'manual' && !warned) {
      warned = true
      await warnThreshold($, p)
    }
    return done
  })

  // ── Intercept: automatic compaction leaves the main conversation alone ────

  on('session.compact', async ($, e, next) => {
    if (e.agentId !== undefined || (e.trigger !== 'auto' && e.trigger !== 'precompute')) return next(e)
    const o = await read($, options)
    if (o.mode !== 'intercept') return next(e)
    if (e.trigger === 'auto') {
      await update($, vetoed, () => true)
      $.ui.toast('Automatic compaction vetoed. Press “New session” to continue with a fresh context.')
    }
    return { skip: 'follow-up (intercept mode): not compacting. Use “New session” or /follow-up to continue in a new session.' }
  })

  // ── The /follow-up command ────────────────────────────────────────────────

  on('command.run', { command: 'follow-up' }, async ($, e) => {
    const cmd = parseCommand(e.args)
    switch (cmd.kind) {
      case 'follow-up':
        return { text: await followUp($, base) }
      case 'here':
        return { text: await followUp($, base, true) }
      case 'panel':
        return { text: await openPanel($) }
      case 'status': {
        const p = await read($, phase)
        const o = await read($, options)
        const c = await read($, context)
        const surfaces = await $.session.surfaces()
        let server = 'reachable (cloud session)'
        try {
          await $.mcp.call(SERVER, 'get_session', {})
        } catch {
          server = 'not reachable (local session: the new session starts with claude --bg)'
        }
        return {
          text: [
            `Session server (${SERVER}): ${server}`,
            `Context: ${c === null ? '–' : ofBasis(c)}`,
            `State: ${describePhase(p)}`,
            `Running: ${loadedVersion ?? 'unknown'} from ${$.plugin.root}`,
            `This copy: ${selfUpdated ?? 'not checked against main (not a clone of the repository, or still checking)'}`,
            ...(accountCopy ? [`Account copy: ${accountCopy}`] : []),
            `Connected apps: ${surfaces.length ? surfaces.join(', ') : 'none'}`,
            `Connections since the mod loaded: ${connections.length ? connections.slice(-6).join(' · ') : 'none'}`,
            bandAskedBy.length
              ? `Band: asked for by ${bandAskedBy.join(', ')}`
              : 'Band: no app has asked to draw it since the mod loaded',
            describeOptions(o),
          ].join('\n'),
        }
      }
      case 'reset':
        return { text: `Options reset to the plugin configuration:\n${describeOptions(await resetOptions($, base))}` }
      case 'set':
        return { text: `Options set:\n${describeOptions(await setOptions($, base, cmd.change))}` }
      case 'help':
        return { text: [cmd.error, HELP].filter(Boolean).join('\n\n') }
    }
  })

  // ── The band above the prompt: the button ─────────────────────────────────

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (!bandAskedBy.includes(e.surface)) bandAskedBy.push(e.surface)
    if (e.props.hasSurvey) return next(e)
    const { Box, Button, Link, Text } = $.ui.resolve(e)
    const p = await read($, phase)
    const o = await read($, options)
    const c = await read($, context)
    const high = o.mode !== 'manual' && c !== null && c >= o.threshold
    const running = RUNNING.includes(p.kind)

    const label =
      p.kind === 'blocked'
        ? `blocked: ${p.reasons.length} unpushed item(s)`
        : p.kind === 'error'
          ? p.handoff
            ? 'the last attempt failed; the handoff is kept (see Options)'
            : 'the last attempt failed (see Options)'
          : running
            ? describePhase(p)
            : high
              ? `context at ${ofBasis(c)}: continue in a new session`
              : `follow-up${c !== null ? ` · context ${ofBasis(c)}` : ''}`

    return (
      <Box flexDirection="row" flexWrap="wrap" gap={1} alignItems="center">
        <Text {...(high || p.kind === 'blocked' ? { color: 'warning' } : { dimColor: true })}>{label}</Text>
        {!running && (
          <Button
            key="new"
            label="New session"
            {...(high ? { variant: 'primary' as const } : {})}
            onPress={() => {
              void followUp($, base)
            }}
          />
        )}
        <Button
          key="options"
          label="Options"
          onPress={() => {
            void openPanel($)
          }}
        />
        {p.kind === 'done' &&
          (p.child.url ? (
            <Text>
              → <Link href={p.child.url} label={p.child.title} />
            </Text>
          ) : (
            <Text>→ claude attach {p.child.id}</Text>
          ))}
      </Box>
    )
  })

  // ── The panel: the mode dropdown and the other options ────────────────────

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Link, Select, Text } = $.ui.resolve(e)
    const p = await read($, phase)
    const o = await read($, options)
    const c = await read($, context)
    const veto = await read($, vetoed)
    const busy = await read($, working)
    const running = RUNNING.includes(p.kind)
    // A mobile app may not draw a Select: there each value is a button.
    const asButtons = e.surface === 'mobile'

    const picker = (
      key: string,
      label: string,
      values: readonly { value: string; label: string }[],
      current: string,
      change: (v: string) => Partial<Options>,
    ) =>
      asButtons ? (
        <Box flexDirection="column">
          <Text>{label}</Text>
          <Box flexDirection="row" flexWrap="wrap" gap={1}>
            {values.map(v => (
              <Button
                key={`${key}-${v.value}`}
                label={v.value === current ? `● ${v.label}` : v.label}
                {...(v.value === current ? { variant: 'primary' as const } : {})}
                onPress={() => {
                  void setOptions($, base, change(v.value))
                }}
              />
            ))}
          </Box>
        </Box>
      ) : (
        <Select
          key={key}
          label={label}
          options={values}
          value={current}
          onSelect={v => {
            void setOptions($, base, change(v))
          }}
        />
      )

    const onOff = [
      { value: 'on', label: 'on' },
      { value: 'off', label: 'off' },
    ]

    return (
      <Box flexDirection="column" gap={1}>
        <Text bold>Session follow-up</Text>
        <Text dimColor>
          Context: {c === null ? '–' : ofBasis(c)} · mode {o.mode}
          {veto ? ' · an automatic compaction was vetoed' : ''}
        </Text>

        <Box flexDirection="column">
          <Text>State: {describePhase(p)}</Text>
          {p.kind === 'blocked' && p.reasons.map(r => <Text color="warning">• {r}</Text>)}
          {p.kind === 'error' && <Text color="error">{p.message}</Text>}
          {p.kind === 'error' && p.handoff && (
            <Text>The handoff was written and is kept: copy it and paste it as the first message of a new session.</Text>
          )}
          {p.kind === 'error' && p.handoff && <Text dimColor>{p.handoff}</Text>}
          {p.kind === 'reviewing' && <Text>Review the handoff and answer the question in the conversation:</Text>}
          {p.kind === 'reviewing' && <Text dimColor>{p.handoff}</Text>}
          {p.kind === 'done' &&
            (p.child.url ? (
              <Text>
                Continues in <Link href={p.child.url} label={p.child.title} />
              </Text>
            ) : (
              <Text>
                Continues in “{p.child.title}”: claude attach {p.child.id}
              </Text>
            ))}
          {p.kind === 'done' && p.notes.map(n => <Text color="warning">• {n}</Text>)}
        </Box>

        {p.kind === 'error' && p.handoff && (
          <Button
            key="copy-handoff"
            label="Copy the handoff"
            onPress={press => {
              void copyHandoff($, p.handoff ?? '', press.surface)
            }}
          />
        )}
        {(p.kind === 'waiting' || p.kind === 'error') && (
          <Button
            key="here"
            label="Create it under this session"
            onPress={() => {
              void followUp($, base, true)
            }}
          />
        )}
        {!running && (
          <Button
            key="create"
            label={busy ? 'Create new session (wait for the turn to end)' : 'Create new session now'}
            variant="primary"
            onPress={() => {
              void followUp($, base)
            }}
          />
        )}

        <Text bold>Options</Text>
        {picker(
          'mode',
          'When it kicks in',
          MODES.map(m => ({ value: m, label: `${m} — ${MODE_DESCRIPTION[m]}` })),
          o.mode,
          v => ({ mode: v as Options['mode'] }),
        )}
        {picker(
          'threshold',
          'Warning threshold',
          THRESHOLDS.map(n => ({ value: String(n), label: `${n} %` })),
          String(o.threshold),
          v => ({ threshold: Number(v) }),
        )}
        {picker('preview', 'Preview the handoff before creating', onOff, o.previewHandoff ? 'on' : 'off', v => ({
          previewHandoff: v === 'on',
        }))}
        {picker('rename', 'Rename the previous session', onOff, o.renamePrevious ? 'on' : 'off', v => ({
          renamePrevious: v === 'on',
        }))}
        {picker(
          'effort',
          'Handoff effort',
          EFFORTS.map(x => ({ value: x, label: x === 'session' ? 'same as the session' : x })),
          o.handoffEffort,
          v => ({ handoffEffort: v as Options['handoffEffort'] }),
        )}
        {picker(
          'start',
          'The new session first',
          STARTS.map(x => ({ value: x, label: x === 'wait' ? 'sums up and waits' : 'carries on' })),
          o.newSessionStart,
          v => ({ newSessionStart: v as Options['newSessionStart'] }),
        )}
        {picker('stash', 'Block on git stash', onOff, o.blockOnStash ? 'on' : 'off', v => ({
          blockOnStash: v === 'on',
        }))}
        {picker(
          'nest',
          'New sessions go under',
          NESTS.map(x => ({ value: x, label: NEST_DESCRIPTION[x] })),
          o.nestUnder,
          v => ({ nestUnder: v as Options['nestUnder'] }),
        )}
        {picker(
          'word',
          'Word in the titles',
          PART_WORD_CHOICES.map(x => ({ value: x, label: x })),
          o.partWord,
          v => ({ partWord: v }),
        )}
        {picker('short', 'Short titles (“part 2”)', onOff, o.shortTitles ? 'on' : 'off', v => ({
          shortTitles: v === 'on',
        }))}
        <Button
          key="reset"
          label="Reset options"
          onPress={() => {
            void resetOptions($, base)
          }}
        />
        <Text dimColor>What you set here overrides the plugin configuration and is kept with the mod on this machine.</Text>
      </Box>
    )
  })
}
