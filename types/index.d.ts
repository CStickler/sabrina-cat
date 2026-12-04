export type Mood = 'napping' | 'stretching' | 'wheel' | 'wandering'

/** What Sabrina is doing and which animation frame she is on. */
export type Pose = { mood: Mood; frame: number }

declare module 'claude-code' {
  interface PluginState {
    'sabrina-cat': { pose: Shaped<Pose> }
  }
}
