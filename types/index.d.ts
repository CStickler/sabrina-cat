export type Mood = 'napping' | 'stretching' | 'wheel' | 'playing' | 'wandering'

/** What Sabrina is doing. Her animation lives in the SVG itself. */
export type Pose = { mood: Mood }

/**
 * How she is answering the Pet button, until `until` (ms since the epoch).
 * purr, annoyed and away draw their own picture; ignore and back keep her
 * mood's picture with a different caption.
 */
export type ReactionKind = 'none' | 'purr' | 'ignore' | 'annoyed' | 'away' | 'back' | 'bat'
export type Reacting = { kind: ReactionKind; until: number }

declare module 'claude-code' {
  interface PluginState {
    'sabrina-cat': { pose: Shaped<Pose>; reaction: Shaped<Reacting>; isPerched: boolean; settingsRev: number }
  }
}
