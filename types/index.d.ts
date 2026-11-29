export type Mode = 'manual' | 'warn' | 'intercept'
export type Effort = 'session' | 'low' | 'medium' | 'high'
export type Start = 'wait' | 'continue'

export type Options = {
  mode: Mode
  threshold: number
  renamePrevious: boolean
  handoffEffort: Effort
  newSessionStart: Start
  blockOnStash: boolean
  claudeCommand: string
}

/** `url` only for a cloud session; a local one is opened with `claude attach <id>`. */
export type Child = { id: string; title: string; url?: string; local?: boolean }

export type Phase =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'writing' }
  | { kind: 'creating' }
  | { kind: 'blocked'; reasons: string[] }
  | { kind: 'error'; message: string }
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
