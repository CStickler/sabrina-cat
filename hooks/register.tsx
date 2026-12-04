import type { Register } from 'claude-code'

const PANE = 'sabrina'
const TITLE = 'Sabrina'

// Bucket 1: one still pose. Each line is drawn as written on a monospaced grid.
const NAPPING = [
  '          z Z',
  '   /\\_/\\',
  '  ( -.- )______',
  '   \\ ^ /       \\~',
  '   (__)(_______)',
]

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'sabrina',
      description: 'Open the pane where Sabrina the cat lives',
    })
    void $.ui.open({ id: PANE, title: TITLE })

    return next(e)
  })

  on('command.run', { command: 'sabrina' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Sabrina is in her pane.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" mono>
        {NAPPING.map(line => (
          <Text>{line}</Text>
        ))}
        <Text dimColor>Sabrina is napping.</Text>
      </Box>
    )
  })
}
