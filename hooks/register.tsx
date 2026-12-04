import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderInput } from 'claude-code'

import type { Mood, Reacting } from '../types'
import {
  BAND_HEIGHT_PX,
  CAPTIONS,
  KAOMOJI,
  PERCH,
  PERCH_KAOMOJI,
  PERCHED_CAPTION,
  PLAY_LOOP_MS,
  REACTION_CAPTIONS,
  REACTION_KAOMOJI,
  REACTION_SVGS,
  SVGS,
  WANDER_LOOP_MS,
} from './art'

const PANE = 'sabrina'
const TITLE = 'Sabrina'

const MINUTE = 60_000

// Perch chance, as 1 in n prompts; 0 never.
const PERCH_ODDS: Record<string, number> = { never: 0, rarely: 6, sometimes: 3, often: 2 }

// The user's settings: plugin.json `userConfig` (read in `register`; a change
// in /config reloads the module), then whatever `/sabrina <setting>` saved in
// her store where /config has no row for her.
type Settings = {
  isMuted: boolean
  stretchAfterMs: number // idle time before she stretches
  longIdleAfterMs: number // ...then before she gets up to mischief
  awayMs: number
  perchOneIn: number
  canBat: boolean
}
type Options = Readonly<Record<string, unknown>>
const SAVED_KEY = 'settings'
let configured: Options = {}
let saved: Options = {}
let settings: Settings = settingsFrom({})

function applySettings() {
  settings = settingsFrom({ ...configured, ...saved })
}

// The overrides `/sabrina <setting>` saved, kept across sessions.
async function loadSaved($: EngineInterface) {
  const value = await $.store.get(SAVED_KEY)
  saved = value && typeof value === 'object' && !Array.isArray(value) ? (value as Options) : {}
  applySettings()
}

// Anything odd typed into /config falls back to the default, and mischief
// never comes before the stretch.
function settingsFrom(options: Readonly<Record<string, unknown>>): Settings {
  const minutes = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value * MINUTE : fallback * MINUTE
  const stretchAfterMs = minutes(options.stretchAfterMinutes, 2)

  return {
    isMuted: options.mute === true,
    stretchAfterMs,
    longIdleAfterMs: Math.max(minutes(options.mischiefAfterMinutes, 5), stretchAfterMs),
    awayMs: minutes(options.awayMinutes, 2),
    perchOneIn: PERCH_ODDS[String(options.perchChance)] ?? 3,
    canBat: options.batAtCursor !== false,
  }
}

// Petting. Poke her POKES_TO_ANNOY times within POKE_WINDOW_MS and she has had
// enough: a tail flick, then she stalks off for AWAY_MS and strolls back.
const PURR_MS = 3_500
const IGNORE_MS = 3_000
// 1 in IGNORE_ONE_IN: which eighth of a second you clicked in, as random as a
// cat (coarse enough that a clock ticking in 16ms steps still rolls fairly).
const IGNORE_ONE_IN = 8
const POKE_WINDOW_MS = 8_000
const POKES_TO_ANNOY = 4
const ANNOYED_MS = 2_500
const BACK_MS = 4_000

// While long idle she cycles through these, in order, and starts again. Play
// and wander spells are whole loops of their SVGs, so none is cut mid-pounce.
const LONG_IDLE_SPELLS: [Mood, number][] = [
  ['wheel', 20_000],
  ['playing', PLAY_LOOP_MS * 3],
  ['wandering', WANDER_LOOP_MS],
]
const CYCLE_MS = LONG_IDLE_SPELLS.reduce((sum, [, ms]) => sum + ms, 0)

// Cat moments. While you type, 1 in BAT_ONE_IN keystrokes (and never twice in
// BAT_COOLDOWN_MS) she wakes to bat at your cursor. Some turns (perchChance)
// she hops onto Claude's thinking line until the reply is done.
const BAT_MS = 2_500
const BAT_ONE_IN = 20
const BAT_COOLDOWN_MS = 90_000

const TICK_MS = 1000

// A roll of 1 in `n`, read off which nth of a second it happens in: as random
// as a person's timing, and coarse enough for a clock ticking in 16ms steps.
const rollOneIn = (now: number, n: number) => Math.floor(now / (1000 / n)) % n === 0

// The band draws every mood BAND_HEIGHT_PX tall, its width following its own
// shape. Left unset, the app stretches her to the band's width.

// Bump the tag when Pose changes shape: it declines what an older version stored.
const pose = atom(
  { plugin: 'sabrina-cat', key: 'pose' } as const,
  { mood: 'napping' as Mood },
  { shape: 'pose-2' },
)

const reaction = atom(
  { plugin: 'sabrina-cat', key: 'reaction' } as const,
  { kind: 'none', until: 0 } as Reacting,
  { shape: 'reaction-1' },
)

// True while she has hopped off the band onto Claude's thinking line.
const isPerched = atom({ plugin: 'sabrina-cat', key: 'isPerched' } as const, false)

// Bumped when `/sabrina <setting>` changes a saved setting, so the band redraws.
const settingsRev = atom({ plugin: 'sabrina-cat', key: 'settingsRev' } as const, 0)

// Module variables start over on a reload, which only means she naps again.
let lastActiveAt = Date.now()
let isWorking = false
let currentMood: Mood = 'napping'
let stopTicking: (() => void) | undefined
let reacting: Reacting = { kind: 'none', until: 0 }
let pokes: number[] = []
let lastBatAt = 0

function moodFor(idleMs: number): Mood {
  if (idleMs < settings.stretchAfterMs) return 'napping'
  if (idleMs < settings.longIdleAfterMs) return 'stretching'
  let intoCycle = (idleMs - settings.longIdleAfterMs) % CYCLE_MS
  for (const [mood, ms] of LONG_IDLE_SPELLS) {
    if (intoCycle < ms) return mood
    intoCycle -= ms
  }

  return 'wheel'
}

// Never awaited by a hook that gates the prompt: the cat must not block you.
function noteActivity($: EngineInterface) {
  void $.clock.now().then(now => { lastActiveAt = now }, () => {})
}

async function tick($: EngineInterface) {
  const now = await $.clock.now()
  await endReactionIfDue($, now)
  // Claude working counts as you being busy: she naps through it.
  const mood = isWorking ? 'napping' : moodFor(now - lastActiveAt)
  // The SVG animates itself, so redraw only when her mood changes.
  if (mood === currentMood) return
  currentMood = mood
  await update($, pose, () => ({ mood }))
}

// ---- Petting -----------------------------------------------------------------

async function setReaction($: EngineInterface, next: Reacting) {
  reacting = next
  await update($, reaction, () => next)
}

// Pressing Pet. Petting is not "you being active": she keeps whatever she was
// doing, so you can pet her mid-play.
async function pet($: EngineInterface) {
  if (reacting.kind === 'annoyed' || reacting.kind === 'away') return
  const now = await $.clock.now()
  pokes = [...pokes.filter(at => now - at < POKE_WINDOW_MS), now]

  if (pokes.length >= POKES_TO_ANNOY) {
    pokes = []
    return setReaction($, { kind: 'annoyed', until: now + ANNOYED_MS })
  }
  if (rollOneIn(now, IGNORE_ONE_IN)) {
    return setReaction($, { kind: 'ignore', until: now + IGNORE_MS })
  }

  return setReaction($, { kind: 'purr', until: now + PURR_MS })
}

// What a reaction turns into when its time is up: annoyed → away → back → none.
async function endReactionIfDue($: EngineInterface, now: number) {
  if (reacting.kind === 'none' || now < reacting.until) return
  if (reacting.kind === 'annoyed') return setReaction($, { kind: 'away', until: now + settings.awayMs })
  if (reacting.kind === 'away') return setReaction($, { kind: 'back', until: now + BACK_MS })

  return setReaction($, { kind: 'none', until: 0 })
}

// ---- Cat moments -------------------------------------------------------------

// A keystroke. Never awaited by the prompt's hook.
async function maybeBat($: EngineInterface) {
  if (settings.isMuted || !settings.canBat || reacting.kind !== 'none') return
  const now = await $.clock.now()
  if (now - lastBatAt < BAT_COOLDOWN_MS || !rollOneIn(now, BAT_ONE_IN)) return
  lastBatAt = now
  await setReaction($, { kind: 'bat', until: now + BAT_MS })
}

// A prompt sent: perhaps she hops onto Claude's thinking line. Not if she has
// stalked off in a huff.
async function maybePerch($: EngineInterface) {
  if (settings.isMuted || settings.perchOneIn === 0) return
  if (reacting.kind === 'annoyed' || reacting.kind === 'away') return
  const now = await $.clock.now()
  if (rollOneIn(now, settings.perchOneIn)) await update($, isPerched, () => true)
}

// ---- /sabrina <setting> ------------------------------------------------------

const HELP = [
  '/sabrina                 open her pane',
  '/sabrina settings        show her settings',
  '/sabrina mute | unmute   hide or show her',
  '/sabrina perch never | rarely | sometimes | often',
  '/sabrina bat on | off    batting at your typing',
  '/sabrina stretch <min>   idle minutes before she stretches',
  '/sabrina mischief <min>  idle minutes before wheel, play and wandering',
  '/sabrina away <min>      minutes she stays away after a huff',
].join('\n')

// What each word after /sabrina changes: the userConfig field and its value,
// or an error to show.
function parseSetting(word: string, arg: string): { field: string; value: boolean | string | number } | string {
  if (word === 'mute' || word === 'unmute') return { field: 'mute', value: word === 'mute' }
  if (word === 'perch') {
    return arg in PERCH_ODDS ? { field: 'perchChance', value: arg } : 'Perch takes never, rarely, sometimes or often.'
  }
  if (word === 'bat') {
    return arg === 'on' || arg === 'off' ? { field: 'batAtCursor', value: arg === 'on' } : 'Bat takes on or off.'
  }
  const field = { stretch: 'stretchAfterMinutes', mischief: 'mischiefAfterMinutes', away: 'awayMinutes' }[word]
  if (!field) return `Sabrina doesn't know "${word}".\n\n${HELP}`
  const minutes = Number(arg)
  if (arg === '' || !Number.isFinite(minutes) || minutes < 0) return `${word} takes a number of minutes, like /sabrina ${word} 3.`

  return { field, value: minutes }
}

// Her rows in /config, or none where this session's /config doesn't list them.
async function configRows($: EngineInterface) {
  try {
    return (await $.config.list()).filter(r => r.provider.plugin === 'sabrina-cat')
  } catch {
    return []
  }
}

// Through /config where it has her row (which reloads her with the new value),
// else saved in her own store and applied at once.
async function changeSetting($: EngineInterface, field: string, value: boolean | string | number) {
  const row = (await configRows($)).find(r => r.key.endsWith(`.${field}`))
  if (row) {
    const { deny } = await $.config.set({ key: row.key, value })
    if (deny) return `Sabrina's ${field} wasn't changed: ${deny}`
    // /config holds it now: drop any older saved value that would outrank it
    if (field in saved) {
      const { [field]: _, ...rest } = saved
      saved = rest
      await $.store.set(SAVED_KEY, saved)
    }
  } else {
    saved = { ...saved, [field]: value }
    await $.store.set(SAVED_KEY, saved)
    applySettings()
    await update($, settingsRev, n => n + 1)
  }

  return `Sabrina's ${field} is now ${String(value)}.`
}

function describeSettings() {
  const minutes = (ms: number) => `${ms / MINUTE} min`
  const perch = Object.keys(PERCH_ODDS).find(k => PERCH_ODDS[k] === settings.perchOneIn) ?? 'sometimes'

  return [
    `Muted: ${settings.isMuted ? 'yes' : 'no'}`,
    `Stretch after: ${minutes(settings.stretchAfterMs)}`,
    `Mischief after: ${minutes(settings.longIdleAfterMs)}`,
    `Away after a huff: ${minutes(settings.awayMs)}`,
    `Perching: ${perch}`,
    `Bat at your typing: ${settings.canBat ? 'on' : 'off'}`,
  ].join('\n')
}

// ---- Drawing -----------------------------------------------------------------

async function drawCat($: EngineInterface, e: RenderInput, isBand: boolean) {
  const { mood } = await read($, pose)
  const { kind } = await read($, reaction)
  const perched = await read($, isPerched)
  const own =
    kind === 'purr' || kind === 'annoyed' || kind === 'away' || kind === 'bat'
      ? kind
      : perched
        ? 'away' // her spot is empty: she's sitting on Claude's work
        : undefined
  const caption = perched
    ? PERCHED_CAPTION
    : kind === 'none'
      ? CAPTIONS[mood]
      : REACTION_CAPTIONS[kind]
  const canPet = !perched && kind !== 'annoyed' && kind !== 'away'

  if (e.surface === 'terminal') {
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box gap={1}>
        <Text>{own ? REACTION_KAOMOJI[own] : KAOMOJI[mood]}</Text>
        <Text dimColor>{caption}</Text>
        {canPet && <Button key="pet" label="🐾 Pet" onPress={() => pet($)} />}
      </Box>
    )
  }

  const { Box, Button, Svg, Text } = $.ui.resolve(e)
  const art = own ? REACTION_SVGS[own] : SVGS[mood]
  return (
    <Box flexDirection="row" alignItems="center" gap={2}>
      <Svg
        key={own ?? mood}
        source={art.source}
        alt={art.alt}
        height={isBand ? BAND_HEIGHT_PX : undefined}
      />
      <Box flexDirection="column" gap={1}>
        <Text dimColor>{caption}</Text>
        {canPet && <Button key="pet" label="🐾 Pet" onPress={() => pet($)} />}
      </Box>
    </Box>
  )
}

export const register: Register = (on, options) => {
  configured = options
  applySettings()

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'sabrina',
      description: 'Open Sabrina\'s pane, or change a setting (/sabrina help)',
      argumentHint: '[help | settings | mute | unmute | perch … | bat … | stretch … | mischief … | away …]',
    })
    noteActivity($)
    await loadSaved($).catch(() => {})
    // a new session has no turn running, so she can't still be perched on one
    await update($, isPerched, () => false)

    stopTicking?.()
    const timer = $.clock.every(TICK_MS, () => void tick($))
    stopTicking = () => timer.cancel()

    return next(e)
  })

  // Anything you do counts as activity. None of these hooks waits on the cat.
  on('prompt.change', async ($, e, next) => {
    noteActivity($)
    void maybeBat($).catch(() => {})
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    noteActivity($)
    isWorking = true
    void maybePerch($).catch(() => {})
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    isWorking = false
    noteActivity($)
    // the reply is done: she hops back down to her band
    void update($, isPerched, () => false).catch(() => {})
    return next(e)
  })

  // Perched on Claude's thinking line, beside the line itself, which keeps its
  // elapsed time and tokens. The terminal has no SVG: she sits after the words.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    if (settings.isMuted || !(await read($, isPerched))) return next(e)

    if (e.surface === 'terminal') {
      return next({ ...e, props: { ...e.props, suffix: `… ${PERCH_KAOMOJI}` } })
    }

    const { Box, Svg } = $.ui.resolve(e)
    const line = await next(e)
    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        <Svg key="perch" source={PERCH.source} alt={PERCH.alt} height={PERCH.heightPx} />
        {line}
      </Box>
    )
  })

  on('command.run', { command: 'sabrina' }, async ($, e) => {
    const [word = '', arg = ''] = e.args.trim().toLowerCase().split(/\s+/)
    if (word === '') {
      await $.ui.open({ id: PANE, title: TITLE })
      return { text: 'Sabrina is in her pane.' }
    }
    if (word === 'help') return { text: HELP }
    if (word === 'settings') return { text: describeSettings() }
    const change = parseSetting(word, arg)
    if (typeof change === 'string') return { text: change }

    return { text: await changeSetting($, change.field, change.value) }
  })

  // Her everyday spot: the band just above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    await read($, settingsRev) // redraw when a /sabrina command changes a setting
    if (settings.isMuted || e.props.hasSurvey) return next(e)

    return drawCat($, e, true)
  })

  // The big view, opened with /sabrina.
  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => drawCat($, e, false))
}
