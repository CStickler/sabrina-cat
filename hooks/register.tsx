import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderInput } from 'claude-code'

import type { Mood, Pose } from '../types'
import { CAPTIONS, POSES } from './art'

const PANE = 'sabrina'
const TITLE = 'Sabrina'

// TEST VALUES: real defaults will be minutes, and settings arrive in Bucket 5.
const STRETCH_AFTER_MS = 30_000
const LONG_IDLE_AFTER_MS = 40_000
// While long idle she runs on her wheel, then wanders a while, and repeats.
const WHEEL_SPELL_MS = 20_000
const WANDER_SPELL_MS = 10_000

const TICK_MS = 400
// Napping and stretching change frame only every few ticks.
const SLOW_EVERY = 4
// Where she stands while wandering, as a share of the spare room.
const WANDER_STEPS = [0, 0.15, 0.3, 0.45, 0.6, 0.45, 0.3, 0.15]
const TICKS_PER_STEP = 3

// Bump the tag when Pose changes shape: it declines what an older version stored.
const pose = atom(
  { plugin: 'sabrina-cat', key: 'pose' } as const,
  { mood: 'napping', frame: 0 } as Pose,
  { shape: 'pose-1' },
)

// Module variables start over on a reload, which only means she naps again.
let lastActiveAt = Date.now()
let isWorking = false
let current: Pose = { mood: 'napping', frame: 0 }
let stopTicking: (() => void) | undefined

// VS Code collapses runs of ordinary spaces; a no-break space keeps the art lined up.
const keepSpaces = (line: string) => line.replace(/ /g, ' ')

const isSlow = (mood: Mood) => mood === 'napping' || mood === 'stretching'

function moodFor(idleMs: number): Mood {
  if (idleMs < STRETCH_AFTER_MS) return 'napping'
  if (idleMs < LONG_IDLE_AFTER_MS) return 'stretching'
  const cycle = WHEEL_SPELL_MS + WANDER_SPELL_MS
  const intoCycle = (idleMs - LONG_IDLE_AFTER_MS) % cycle

  return intoCycle < WHEEL_SPELL_MS ? 'wheel' : 'wandering'
}

// Never awaited by a hook that gates the prompt: the cat must not block you.
function noteActivity($: EngineInterface) {
  void $.clock.now().then(now => { lastActiveAt = now }, () => {})
}

async function tick($: EngineInterface) {
  const now = await $.clock.now()
  // Claude working counts as you being busy: she naps through it.
  const mood = isWorking ? 'napping' : moodFor(now - lastActiveAt)
  const isNewMood = mood !== current.mood
  current = { mood, frame: isNewMood ? 0 : current.frame + 1 }
  if (!isNewMood && isSlow(mood) && current.frame % SLOW_EVERY !== 0) return
  await update($, pose, () => current)
}

async function drawCat($: EngineInterface, e: RenderInput, room: number) {
  const { Box, Text } = $.ui.resolve(e)
  const { mood, frame } = await read($, pose)
  const frames = POSES[mood]
  const art = frames[Math.floor(frame / (isSlow(mood) ? SLOW_EVERY : 1)) % frames.length] ?? frames[0] ?? []

  let indent = 0
  if (mood === 'wandering') {
    const width = Math.max(...art.map(row => row.length))
    const spare = Math.max(0, room - width - 2)
    const step = WANDER_STEPS[Math.floor(frame / TICKS_PER_STEP) % WANDER_STEPS.length] ?? 0
    indent = Math.round(spare * step)
  }
  const pad = ' '.repeat(indent)

  return (
    <Box flexDirection="column" mono>
      {art.map(row => (
        <Text mono>{keepSpaces(pad + row)}</Text>
      ))}
      <Text dimColor>{CAPTIONS[mood]}</Text>
    </Box>
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'sabrina',
      description: 'Open the big pane where Sabrina the cat lives',
    })
    noteActivity($)

    stopTicking?.()
    const timer = $.clock.every(TICK_MS, () => void tick($))
    stopTicking = () => timer.cancel()

    return next(e)
  })

  // Anything you do counts as activity.
  on('prompt.change', async ($, e, next) => {
    noteActivity($)
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    noteActivity($)
    isWorking = true
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    isWorking = false
    noteActivity($)
    return next(e)
  })

  on('command.run', { command: 'sabrina' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Sabrina is in her pane.' }
  })

  // Her everyday spot: the band just above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    return drawCat($, e, e.props.bodyColumns)
  })

  // The big view, opened with /sabrina.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    return drawCat($, e, e.props.bodyColumns)
  })
}
