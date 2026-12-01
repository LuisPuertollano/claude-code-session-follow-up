export type Mode = 'manual' | 'warn' | 'intercept'
export type Effort = 'session' | 'low' | 'medium' | 'high'
export type Start = 'wait' | 'continue'
/** Where a new session goes: under the first session of the chain, or under the previous one. */
export type Nest = 'first' | 'group' | 'previous'

export type Options = {
  mode: Mode
  threshold: number
  renamePrevious: boolean
  handoffEffort: Effort
  newSessionStart: Start
  blockOnStash: boolean
  nestUnder: Nest
  partWord: string
  shortTitles: boolean
  claudeCommand: string
  /** Show the handoff and ask before creating the new session. */
  previewHandoff: boolean
}

/** `url` only for a cloud session; a local one is opened with `claude attach <id>`. */
export type Child = { id: string; title: string; url?: string; local?: boolean }

export type Phase =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'writing' }
  /** The handoff is shown and the person is asked to create, cancel or add notes. */
  | { kind: 'reviewing'; handoff: string }
  | { kind: 'creating' }
  | { kind: 'waiting'; rootId: string; requestId: string; handoff?: string }
  | { kind: 'blocked'; reasons: string[] }
  /** `handoff`: the one written before the attempt failed, kept to paste into a new session. */
  | { kind: 'error'; message: string; handoff?: string }
  | { kind: 'done'; child: Child; notes: string[] }

declare module 'claude-code' {
  interface PluginState {
    'follow-up': {
      phase: Shaped<Phase>
      options: Shaped<Options>
      context: number | null
      working: boolean
      vetoed: boolean
    }
  }
}
