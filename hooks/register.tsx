import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderInput } from 'claude-code'

import type { Mood } from '../types'
import { CAPTIONS, KAOMOJI, SVGS, WANDER_LOOP_MS } from './art'

const PANE = 'sabrina'
const TITLE = 'Sabrina'

// TEST VALUES: real defaults will be minutes, and settings arrive in Bucket 5.
const STRETCH_AFTER_MS = 30_000
const LONG_IDLE_AFTER_MS = 40_000
// While long idle she runs on her wheel, then wanders a while, and repeats.
// The wander spell is one there-and-back loop through her room.
const WHEEL_SPELL_MS = 20_000
const WANDER_SPELL_MS = WANDER_LOOP_MS

const TICK_MS = 1000

// The band is a small strip: each mood has its own height there (SVGS[mood].bandHeight), its width
// following its own shape. Left unset, the app stretches her to the band's width.

// Bump the tag when Pose changes shape: it declines what an older version stored.
const pose = atom(
  { plugin: 'sabrina-cat', key: 'pose' } as const,
  { mood: 'napping' as Mood },
  { shape: 'pose-2' },
)

// Module variables start over on a reload, which only means she naps again.
let lastActiveAt = Date.now()
let isWorking = false
let currentMood: Mood = 'napping'
let stopTicking: (() => void) | undefined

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
  // The SVG animates itself, so redraw only when her mood changes.
  if (mood === currentMood) return
  currentMood = mood
  await update($, pose, () => ({ mood }))
}

async function drawCat($: EngineInterface, e: RenderInput, isBand: boolean) {
  const { mood } = await read($, pose)

  if (e.surface === 'terminal') {
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box>
        <Text>{KAOMOJI[mood]}  </Text>
        <Text dimColor>{CAPTIONS[mood]}</Text>
      </Box>
    )
  }

  const { Box, Svg, Text } = $.ui.resolve(e)
  const art = SVGS[mood]
  return (
    <Box flexDirection="column">
      <Svg key={mood} source={art.source} alt={art.alt} height={isBand ? art.bandHeight : undefined} />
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

    return drawCat($, e, true)
  })

  // The big view, opened with /sabrina.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => drawCat($, e, false))
}
