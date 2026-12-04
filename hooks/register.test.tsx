import { expect, test } from 'claude-code/testing'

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
