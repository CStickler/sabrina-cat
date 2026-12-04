import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { BAND_HEIGHT_PX, KAOMOJI, SVGS, WANDER_LOOP_MS } from './art'

const BAND = {
  plugin: 'sabrina-cat',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('she naps in the band as an SVG on graphical surfaces', async ($, on) => {
  for (const surface of ['desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const art = await ui.find({ type: 'Svg' })
    expect(art).toBeTruthy()
    expect(art?.props.height).toBe(BAND_HEIGHT_PX)
    expect((await ui.find({ type: 'Text', text: /napping/ }))?.text).toBe('Sabrina is napping.')
    await ui.unmount()
  }
})

test('the terminal gets a kaomoji instead', async ($, on) => {
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Svg' })).toBeFalsy()
  expect((await ui.find({ type: 'Text', text: /ᶻᶻ/ }))?.text).toContain('ᵕ')
  await ui.unmount()
})

test('every terminal face has cat ears', async () => {
  for (const face of Object.values(KAOMOJI)) expect(face).toContain('^')
})

test('she yields the band to a survey', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({
    ...BAND,
    surface: 'vscode',
    props: { ...BAND.props, hasSurvey: true },
  })
  expect(await ui.find({ type: 'Svg' })).toBeFalsy()
  await ui.unmount()
})

test('her walk through the room is a well-formed, looping animation', () => {
  const room = SVGS.wandering.source
  const walk = room.match(/type="translate" values="([^"]+)" keyTimes="([^"]+)"/)
  expect(walk).toBeTruthy()
  const values = walk![1]!.split(';')
  const times = walk![2]!.split(';').map(Number)
  // SMIL drops an animation whose lists differ in length
  expect(values.length).toBe(times.length)
  expect(times[0]).toBe(0)
  expect(times[times.length - 1]).toBe(1)
  for (let i = 1; i < times.length; i++) expect(times[i]!).toBeGreaterThanOrEqual(times[i - 1]!)
  // she ends where she began, so the loop has no jump
  expect(values[values.length - 1]).toBe(values[0])
  expect(WANDER_LOOP_MS).toBeGreaterThan(10_000)
})

test('every mood has a drawing, a caption and a terminal face', () => {
  const moods = Object.keys(SVGS)
  expect(moods).toContain('playing')
  for (const mood of moods) {
    expect(SVGS[mood as keyof typeof SVGS].source.startsWith('<svg')).toBe(true)
    expect(KAOMOJI[mood as keyof typeof KAOMOJI]).toBeTruthy()
  }
})

// Whether she ignores you is read off which eighth of a second you click in, so
// each test fixes the clock: 1.000s is ignored, 1.130s is not.
test('petting makes her purr, and too much petting sends her off in a huff', async ($, on) => {
  on('clock.now', () => ({ value: 1_130 }))
  const ui = await $.ui.mount({ ...BAND, surface: 'vscode' })

  await ui.press({ key: 'pet' })
  expect((await ui.find({ type: 'Text', text: /purrs/ }))?.text).toBe('Sabrina purrs.')
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toMatch(/purring/)

  await ui.press({ key: 'pet' })
  await ui.press({ key: 'pet' })
  await ui.press({ key: 'pet' })
  expect((await ui.find({ type: 'Text', text: /tail/ }))?.text).toBe('Sabrina flicks her tail. Hmph.')
  // a cat in a huff cannot be petted
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})

test('sometimes she ignores you entirely', async ($, on) => {
  on('clock.now', () => ({ value: 1_000 }))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  await ui.press({ key: 'pet' })
  expect((await ui.find({ type: 'Text', text: /ignores/ }))?.text).toBe('Sabrina ignores you.')
  await ui.unmount()
})

// At 100.000s both rolls come up: 1-in-3 for perching, 1-in-20 for batting.
const LUCKY_NOW = 100_000

const SPINNER = {
  plugin: 'sabrina-cat',
  component: 'Spinner',
  props: { word: 'Pondering', message: null, suffix: '…', mode: 'thinking' },
} as const

test('she hops onto the thinking line, and back when the reply is done', async ($, on) => {
  on('clock.now', () => ({ value: LUCKY_NOW }))
  on('prompt.submit', (_, e) => e)
  on('turn.complete', () => ({ text: '' }))
  await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })

  const line = await $.ui.mount({ ...SPINNER, surface: 'vscode' })
  expect((await line.find({ type: 'Svg' }))?.props.alt).toMatch(/thinking line/)
  await line.unmount()

  const band = await $.ui.mount({ ...BAND, surface: 'vscode' })
  expect((await band.find({ type: 'Text', text: /Claude's work/ }))?.text).toBe(
    "Sabrina is sitting on Claude's work.",
  )
  expect(await band.find({ type: 'Button' })).toBeUndefined()
  await band.unmount()

  await $.turn.complete({ answer: 'done', durationMs: 900, isAborted: false, turnId: 't1', reason: 'answer' })
  const after = await $.ui.mount({ ...SPINNER, surface: 'vscode' })
  expect(await after.find({ type: 'Svg' })).toBeFalsy()
  await after.unmount()
})

test('while you type she may bat at your cursor', async ($, on) => {
  on('clock.now', () => ({ value: LUCKY_NOW }))
  on('prompt.change', (_, e) => e)
  // prompt.change is raised only by the engine, so the kit's types leave it off
  // $.prompt; the test runtime raises it all the same.
  const prompt = $.prompt as unknown as { change: (e: object) => Promise<unknown> }
  await prompt.change({ text: 'h', cursor: 1, origin: { kind: 'typing' } })

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await band.find({ type: 'Text', text: /bats/ }))?.text).toBe('Sabrina bats at your typing!')
  await band.unmount()
})

// ---- Settings ----------------------------------------------------------------

test('muted, she leaves the band to whatever else is there', { options: { mute: true } }, async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  for (const surface of ['terminal', 'vscode'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Svg' })).toBeFalsy()
    expect(await ui.find({ type: 'Button' })).toBeUndefined()
    await ui.unmount()
  }
})

test('with perching set to never, she stays on her band', { options: { perchChance: 'never' } }, async ($, on) => {
  on('clock.now', () => ({ value: LUCKY_NOW }))
  on('prompt.submit', (_, e) => e)
  await $.prompt.submit({ text: 'hello', wait: false, origin: { kind: 'composer' } })

  const line = await $.ui.mount({ ...SPINNER, surface: 'vscode' })
  expect(await line.find({ type: 'Svg' })).toBeFalsy()
  await line.unmount()
})

test('with batting off, typing leaves her napping', { options: { batAtCursor: false } }, async ($, on) => {
  on('clock.now', () => ({ value: LUCKY_NOW }))
  on('prompt.change', (_, e) => e)
  const prompt = $.prompt as unknown as { change: (e: object) => Promise<unknown> }
  await prompt.change({ text: 'h', cursor: 1, origin: { kind: 'typing' } })

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await band.find({ type: 'Text', text: /bats/ })).toBeFalsy()
  await band.unmount()
})

// ---- /sabrina <setting> ------------------------------------------------------

const RUN = { command: 'sabrina', origin: { kind: 'composer' } } as const
const run = ($: Engine, args: string) =>
  ($.command.run as unknown as (e: object) => Promise<{ text?: string }>)({ ...RUN, args })

test('/sabrina mute hides her straight away, and unmute brings her back', async ($, on) => {
  mock.store(on)
  expect((await run($, 'mute')).text).toBe("Sabrina's mute is now true.")
  const muted = await $.ui.mount({ ...BAND, surface: 'vscode' })
  expect(await muted.find({ type: 'Svg' })).toBeFalsy()
  await muted.unmount()

  await run($, 'unmute')
  const back = await $.ui.mount({ ...BAND, surface: 'vscode' })
  expect(await back.find({ type: 'Svg' })).toBeTruthy()
  await back.unmount()
})

test('/sabrina settings shows what she is set to', async ($, on) => {
  mock.store(on)
  await run($, 'perch often')
  await run($, 'stretch 3')
  const { text } = await run($, 'settings')
  expect(text).toContain('Perching: often')
  expect(text).toContain('Stretch after: 3 min')
})

test('/sabrina explains a setting it cannot take', async $ => {
  expect((await run($, 'perch always')).text).toMatch(/never, rarely/)
  expect((await run($, 'stretch soon')).text).toMatch(/number of minutes/)
  expect((await run($, 'dance')).text).toMatch(/doesn't know "dance"/)
})
