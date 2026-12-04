// Sabrina's poses, drawn in plain ASCII. Each pose is a list of frames and each
// frame a list of rows. Backslashes are doubled because these are JS strings.

import type { Mood } from '../types'

export const POSES: Record<Mood, string[][]> = {
  napping: [
    [
      '           z     ',
      '   /\\_/\\         ',
      '  ( -.- )______  ',
      '   \\ ^ /       \\~',
      '   (__)(_______) ',
    ],
    [
      '          Z  z   ',
      '   /\\_/\\         ',
      '  ( -.- )______  ',
      '   \\ ^ /       \\~',
      '   (__)(_______) ',
    ],
  ],
  stretching: [
    [
      '                     ',
      ' ~\\_______           ',
      '   |      \\___ /\\_/\\ ',
      '   ||         ( -.- )',
      '   ||         `"\'"\'"`',
    ],
    [
      '               *yawn*',
      ' ~\\_______           ',
      '   |      \\___ /\\_/\\ ',
      '   ||         ( >O< )',
      '   ||         `"\'"\'"`',
    ],
  ],
  wheel: [
    [
      '  .=-=-=-=-.  ',
      ' /  /\\_/\\   \\ ',
      '|  ( ^.^ )~  |',
      '|   /|  |\\   |',
      ' \\          / ',
      '  \'-=-=-=-=\'  ',
    ],
    [
      '  .-=-=-=-=.  ',
      ' /  /\\_/\\   \\ ',
      '|  ( ^.^ )~  |',
      '|   \\|  |/   |',
      ' \\          / ',
      '  \'=-=-=-=-\'  ',
    ],
  ],
  wandering: [
    [
      '        /\\_/\\ ',
      ' ~_____( o.o )',
      ' (        ^ / ',
      '  / \\    / \\  ',
    ],
    [
      '        /\\_/\\ ',
      ' ~_____( o.o )',
      ' (        ^ / ',
      '  | |    | |  ',
    ],
  ],
}

export const CAPTIONS: Record<Mood, string> = {
  napping: 'Sabrina is napping.',
  stretching: 'Sabrina stretches and yawns.',
  wheel: 'Sabrina is running on her wheel!',
  wandering: 'Sabrina is wandering about.',
}
