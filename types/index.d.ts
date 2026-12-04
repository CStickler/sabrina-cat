export type Mood = 'napping' | 'stretching' | 'wheel' | 'playing' | 'wandering'

/** What Sabrina is doing. Her animation lives in the SVG itself. */
export type Pose = { mood: Mood }

declare module 'claude-code' {
  interface PluginState {
    'sabrina-cat': { pose: Shaped<Pose> }
  }
}
