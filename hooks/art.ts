// Sabrina's look. Graphical surfaces get an SVG per mood, animated by the SVG
// itself (SMIL), so the mod only redraws when her mood changes. The terminal,
// which draws no SVG, gets a one-line kaomoji.

import type { Mood } from '../types'

const FUR = '#1d1b24'
const RIM = '#6a6680' // a soft outline so a black cat shows on a dark theme
const EYE = '#f5cd4f'
const PUPIL = '#141218'
const PINK = '#f4a7b9'
const LINE = '#c9c5d8'
const WHISKER = '#8f8aa3'

const furred = `fill="${FUR}" stroke="${RIM}" stroke-width="1.5" stroke-linejoin="round"`

// A stroke drawn twice, rim under fur, for tails and legs.
const limb = (d: string, width: number) =>
  `<path d="${d}" fill="none" stroke="${RIM}" stroke-width="${width + 2}" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="${FUR}" stroke-width="${width}" stroke-linecap="round"/>`

// `top` moves the canvas up so a hop can rise above y = 0 without being cut.
const svg = (w: number, h: number, body: string, top = 0) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 ${top} ${w} ${h}">${body}</svg>`

type Eyes = 'open' | 'shut' | 'happy' | 'grumpy'

const arc = (x1: number, y1: number, qx: number, qy: number, x2: number, y2: number) =>
  `<path d="M${x1} ${y1} Q${qx} ${qy} ${x2} ${y2}" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>`

// Front-facing head, centred on (cx, cy). Eyes: open, shut (sleepy, curved
// down), happy (^ ^, curved up) or grumpy (open, heavy lids pulled down).
function head(cx: number, cy: number, eyes: Eyes, mouth = '') {
  const ears =
    `<path d="M${cx - 19} ${cy - 10} L${cx - 20} ${cy - 30} L${cx - 4} ${cy - 18} Z" ${furred}/>` +
    `<path d="M${cx + 19} ${cy - 10} L${cx + 20} ${cy - 30} L${cx + 4} ${cy - 18} Z" ${furred}/>` +
    `<path d="M${cx - 16} ${cy - 14} L${cx - 16.5} ${cy - 25} L${cx - 8} ${cy - 18} Z" fill="${PINK}" opacity=".75"/>` +
    `<path d="M${cx + 16} ${cy - 14} L${cx + 16.5} ${cy - 25} L${cx + 8} ${cy - 18} Z" fill="${PINK}" opacity=".75"/>`
  const openEyes = [-9, 9]
    .map(
      dx =>
        `<ellipse cx="${cx + dx}" cy="${cy}" rx="4.8" ry="5.8" fill="${EYE}"/>` +
        `<ellipse cx="${cx + dx}" cy="${cy + 0.5}" rx="1.7" ry="4.2" fill="${PUPIL}"/>` +
        `<circle cx="${cx + dx + 1.6}" cy="${cy - 2}" r="1.3" fill="#fff"/>`,
    )
    .join('')
  // lids slanting down toward the nose: the universal cat glare
  const lids = [-1, 1]
    .map(
      s =>
        `<path d="M${cx + s * 15} ${cy - 7} L${cx + s * 3.5} ${cy - 7} L${cx + s * 3.5} ${cy + 0.5} L${cx + s * 15} ${cy - 2.5} Z" fill="${FUR}"/>` +
        `<path d="M${cx + s * 3.5} ${cy + 0.5} L${cx + s * 14.5} ${cy - 2.5}" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round"/>`,
    )
    .join('')
  const face = {
    open: openEyes,
    grumpy: openEyes + lids,
    shut: arc(cx - 14, cy + 1, cx - 9, cy + 5, cx - 4, cy + 1) + arc(cx + 4, cy + 1, cx + 9, cy + 5, cx + 14, cy + 1),
    happy: arc(cx - 14, cy + 2, cx - 9, cy - 4, cx - 4, cy + 2) + arc(cx + 4, cy + 2, cx + 9, cy - 4, cx + 14, cy + 2),
  }[eyes]
  const nose = `<path d="M${cx - 2.2} ${cy + 7} L${cx + 2.2} ${cy + 7} L${cx} ${cy + 9.5} Z" fill="${PINK}"/>`
  const smile =
    mouth ||
    `<path d="M${cx} ${cy + 9.5} Q${cx - 2.5} ${cy + 12} ${cx - 4.5} ${cy + 10.5} M${cx} ${cy + 9.5} Q${cx + 2.5} ${cy + 12} ${cx + 4.5} ${cy + 10.5}" fill="none" stroke="${LINE}" stroke-width="1.1" stroke-linecap="round"/>`
  const cheeks =
    `<circle cx="${cx - 14}" cy="${cy + 8}" r="3.2" fill="${PINK}" opacity=".3"/>` +
    `<circle cx="${cx + 14}" cy="${cy + 8}" r="3.2" fill="${PINK}" opacity=".3"/>`
  const whiskers = [-1, 1]
    .map(
      s =>
        `<path d="M${cx + s * 11} ${cy + 8} L${cx + s * 27} ${cy + 5} M${cx + s * 11} ${cy + 10} L${cx + s * 27} ${cy + 12}" stroke="${WHISKER}" stroke-width=".8"/>`,
    )
    .join('')

  return `${ears}<circle cx="${cx}" cy="${cy}" r="21" ${furred}/>${face}${cheeks}${nose}${smile}${whiskers}`
}

// Side-view cat facing right, body centred on (0, 0), feet at y = 20.
// `stride` is the seconds per step; 0 stands still.
function sideCat(stride: number) {
  const leg = (x: number, phase: number) => {
    const swing =
      stride > 0
        ? `<animateTransform attributeName="transform" type="rotate" values="-28 ${x} 4;28 ${x} 4;-28 ${x} 4" dur="${stride}s" begin="${-phase * stride}s" repeatCount="indefinite"/>`
        : ''
    return `<g>${limb(`M${x} 4 L${x} 20`, 5)}${swing}</g>`
  }
  const tail = `<g>${limb('M-24 -4 C-38 -8 -44 -24 -34 -32', 5)}<animateTransform attributeName="transform" type="rotate" values="0 -24 -4;-10 -24 -4;0 -24 -4" dur="1.4s" repeatCount="indefinite"/></g>`
  const ears =
    `<path d="M19 -17 L19 -31 L28 -21 Z" ${furred}/>` +
    `<path d="M30 -21 L38 -31 L39 -15 Z" ${furred}/>` +
    `<path d="M21 -20 L21 -27 L26 -21.5 Z" fill="${PINK}" opacity=".75"/>`
  const face =
    `<circle cx="28" cy="-9" r="13" ${furred}/>` +
    `<ellipse cx="33" cy="-11" rx="3" ry="3.6" fill="${EYE}"/>` +
    `<ellipse cx="33.6" cy="-10.6" rx="1.1" ry="2.7" fill="${PUPIL}"/>` +
    `<circle cx="34.4" cy="-12.4" r=".9" fill="#fff"/>` +
    `<circle cx="40.5" cy="-6" r="1.5" fill="${PINK}"/>` +
    `<circle cx="32" cy="-3" r="2.6" fill="${PINK}" opacity=".3"/>` +
    `<path d="M38 -4 L51 -6 M38 -2 L51 0" stroke="${WHISKER}" stroke-width=".8"/>`

  return (
    tail +
    leg(-16, 0.5) +
    leg(15, 0) +
    `<ellipse cx="0" cy="0" rx="26" ry="12.5" ${furred}/>` +
    leg(-11, 0) +
    leg(20, 0.5) +
    ears +
    face
  )
}

const zee = (x: number, size: number, begin: number) =>
  `<text x="${x}" y="30" font-family="sans-serif" font-weight="bold" font-size="${size}" fill="${LINE}" opacity="0">z` +
  `<animate attributeName="opacity" values="0;.9;0" dur="3s" begin="${begin}s" repeatCount="indefinite"/>` +
  `<animateTransform attributeName="transform" type="translate" values="0 6;6 -10" dur="3s" begin="${begin}s" repeatCount="indefinite"/></text>`

const NAPPING = svg(
  150,
  92,
  // tail curled round the front, loaf body that breathes, head resting on it
  limb('M112 68 C118 88 72 92 46 84', 7) +
    `<ellipse cx="78" cy="64" rx="42" ry="22" ${furred}><animate attributeName="ry" values="22;24;22" dur="3s" repeatCount="indefinite"/></ellipse>` +
    head(48, 60, 'shut') +
    zee(92, 11, 0) +
    zee(102, 14, 1) +
    zee(114, 17, 2),
)

const STRETCHING = svg(
  130,
  118,
  // sitting up, eyes shut, a big yawn and a body that stretches tall
  limb('M84 104 C108 102 110 78 98 68', 6) +
    `<ellipse cx="62" cy="88" rx="26" ry="22" ${furred}><animate attributeName="ry" values="22;26;26;22" keyTimes="0;.35;.7;1" dur="2.6s" repeatCount="indefinite"/></ellipse>` +
    `<ellipse cx="53" cy="109" rx="6.5" ry="4.2" ${furred}/><ellipse cx="71" cy="109" rx="6.5" ry="4.2" ${furred}/>` +
    head(
      62,
      50,
      'shut',
      `<ellipse cx="62" cy="62" rx="3.4" ry="1" fill="${PINK}" stroke="${PUPIL}" stroke-width=".8"><animate attributeName="ry" values="1;4.5;4.5;1" keyTimes="0;.35;.7;1" dur="2.6s" repeatCount="indefinite"/></ellipse>`,
    ),
)

const WHEEL = (() => {
  const cx = 66
  const cy = 60
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + 52 * Math.cos(a)).toFixed(1)}" y2="${(cy + 52 * Math.sin(a)).toFixed(1)}" stroke="${WHISKER}" stroke-width="1.4" opacity=".7"/>`
  }).join('')

  // A tight canvas and a full-size cat: she fills the wheel instead of
  // rattling round in it.
  return svg(
    132,
    124,
    `<path d="M${cx} ${cy} L42 120 M${cx} ${cy} L90 120 M30 120 L102 120" stroke="${RIM}" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="${cx}" cy="${cy}" r="58" fill="${WHISKER}" fill-opacity=".08" stroke="${WHISKER}" stroke-width="5"/>` +
      // spokes and tread turn together, clockwise, as her running pushes them
      `<g>${spokes}<circle cx="${cx}" cy="${cy}" r="54" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="3 7"/>` +
      `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="1.4s" repeatCount="indefinite"/></g>` +
      `<circle cx="${cx}" cy="${cy}" r="5" fill="${RIM}"/>` +
      `<g transform="translate(${cx + 2} 92)"><g>${sideCat(0.32)}` +
      `<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur=".32s" repeatCount="indefinite"/></g></g>`,
  )
})()

// ---- The living room she wanders through ------------------------------------

const WOOD = '#9c6b48'
const WOOD_DARK = '#6e4a31'
const COUCH = '#7a5a8c'
const COUCH_DARK = '#5c4270'
const COUCH_LIGHT = '#9479a6'

const FLOOR_Y = 96
const ROOM_W = 600

const couch =
  `<rect x="94" y="88" width="6" height="8" fill="${WOOD_DARK}"/><rect x="220" y="88" width="6" height="8" fill="${WOOD_DARK}"/>` +
  `<rect x="92" y="34" width="136" height="34" rx="9" fill="${COUCH}"/>` +
  `<rect x="88" y="66" width="144" height="22" rx="4" fill="${COUCH_DARK}"/>` +
  `<rect x="100" y="60" width="58" height="12" rx="4" fill="${COUCH_LIGHT}"/><rect x="162" y="60" width="58" height="12" rx="4" fill="${COUCH_LIGHT}"/>` +
  `<rect x="82" y="48" width="20" height="40" rx="7" fill="${COUCH_DARK}"/><rect x="218" y="48" width="20" height="40" rx="7" fill="${COUCH_DARK}"/>`

const table =
  `<rect x="298" y="60" width="5" height="36" fill="${WOOD_DARK}"/><rect x="379" y="60" width="5" height="36" fill="${WOOD_DARK}"/>` +
  `<rect x="290" y="54" width="102" height="7" rx="2" fill="${WOOD}"/>` +
  // a mug, steaming, for her to hop over
  `<rect x="366" y="43" width="11" height="11" rx="2" fill="#e8d7bb"/>` +
  `<path d="M377 46 q5 0 5 3 q0 3 -5 3" fill="none" stroke="#e8d7bb" stroke-width="1.6"/>` +
  `<path d="M370 40 q-3 -4 0 -8 M374 40 q-3 -4 0 -8" fill="none" stroke="${LINE}" stroke-width="1" opacity=".6">` +
  `<animate attributeName="opacity" values=".1;.6;.1" dur="2.5s" repeatCount="indefinite"/></path>`

const chair =
  `<rect x="442" y="72" width="5" height="24" fill="${WOOD_DARK}"/><rect x="481" y="72" width="5" height="24" fill="${WOOD_DARK}"/>` +
  `<rect x="481" y="28" width="6" height="46" rx="2" fill="${WOOD}"/>` +
  `<rect x="438" y="66" width="50" height="7" rx="2" fill="${WOOD}"/>`

// Her route, as [x, y, seconds to get there from the point before]. y is where
// her body sits: 76 on the floor, 40 on the couch, 34 on the table, 46 on the
// chair; the low y values between are the tops of her hops.
const ROUTE: [number, number, number][] = [
  [30, 76, 0],
  [80, 76, 1.2],
  [98, 22, 0.35], // up past the couch arm
  [120, 40, 0.3],
  [196, 40, 1.6], // a stroll along the cushions
  [196, 40, 0.7], //   and a pause to look about
  [226, 18, 0.35], // over the other arm
  [256, 76, 0.35],
  [272, 76, 0.4],
  [292, 14, 0.35], // up onto the table
  [318, 34, 0.3],
  [318, 34, 1.0],
  [356, 4, 0.4], // clear over the mug
  [404, 76, 0.4],
  [424, 76, 0.5],
  [444, 22, 0.3], // onto the chair
  [460, 46, 0.3],
  [460, 46, 0.9],
  [502, 2, 0.35], // over the chair back
  [544, 76, 0.4],
  [570, 76, 0.5],
]

// There and back again: the same route reversed, facing the other way.
const BACK = ROUTE.slice(0, -1)
  .reverse()
  // reaching a point on the way back takes as long as leaving it did going out
  .map(([x, y], i) => [x, y, ROUTE[ROUTE.length - 1 - i]?.[2] ?? 0.3] as [number, number, number])
const FULL: [number, number, number][] = [...ROUTE, ...BACK]
const STEPS = FULL.map(([, , dt]) => dt)
const LOOP_S = STEPS.reduce((sum, dt) => sum + dt, 0)
const HALF_S = ROUTE.reduce((sum, [, , dt]) => sum + dt, 0)

/** How long one there-and-back loop through the room takes, in ms. */
export const WANDER_LOOP_MS = Math.round(LOOP_S * 1000)

const WANDERING = (() => {
  let elapsed = 0
  const keyTimes = STEPS.map(dt => {
    elapsed += dt
    return (elapsed / LOOP_S).toFixed(4)
  })
  keyTimes[keyTimes.length - 1] = '1'
  const values = FULL.map(([x, y]) => `${x} ${y}`).join(';')
  const turnAt = (HALF_S / LOOP_S).toFixed(4)

  return svg(
    ROOM_W,
    128,
    `<line x1="6" y1="${FLOOR_Y}" x2="${ROOM_W - 6}" y2="${FLOOR_Y}" stroke="${WHISKER}" stroke-width="1.2" opacity=".5"/>` +
      couch +
      table +
      chair +
      `<g><animateTransform attributeName="transform" type="translate" values="${values}" keyTimes="${keyTimes.join(';')}" dur="${LOOP_S}s" repeatCount="indefinite"/>` +
      `<g><animateTransform attributeName="transform" type="scale" values="1 1;-1 1" keyTimes="0;${turnAt}" calcMode="discrete" dur="${LOOP_S}s" repeatCount="indefinite"/>` +
      sideCat(0.55) +
      `</g></g>`,
    -30,
  )
})()

// ---- Playing: swatting a toy on a string ------------------------------------

/** How long one play loop (four swats and a pounce) takes, in ms. */
export const PLAY_LOOP_MS = 4800

const PLAYING = (() => {
  const px = 150 // where the string hangs from
  const toy =
    `<line x1="${px}" y1="-30" x2="${px}" y2="40" stroke="${LINE}" stroke-width="1"/>` +
    `<g transform="translate(${px} 44)">` +
    `<path d="M0 -2 q-9 -8 -14 -2 M0 -2 q-3 -12 -9 -11 M0 -2 q8 -9 13 -4" fill="none" stroke="#7fc8c3" stroke-width="2.2" stroke-linecap="round"/>` +
    `<circle r="6.5" fill="${PINK}"/><circle cx="-2" cy="-2" r="2" fill="#fff" opacity=".5"/></g>`
  const swing = (dur: number) =>
    `<animateTransform attributeName="transform" type="rotate" values="-32 ${px} -30;26 ${px} -30;-32 ${px} -30" keyTimes="0;.5;1" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1" dur="${dur}s" repeatCount="indefinite"/>`
  // a front paw reaching up and batting, quicker than the toy swings
  const paw =
    `<g>${limb('M20 -2 L34 -22', 5)}<circle cx="34" cy="-22" r="3.4" fill="${FUR}" stroke="${RIM}" stroke-width="1"/>` +
    `<animateTransform attributeName="transform" type="rotate" values="20 20 -2;-30 20 -2;20 20 -2" dur=".6s" repeatCount="indefinite"/></g>`
  const loop = PLAY_LOOP_MS / 1000

  return svg(
    220,
    128,
    `<line x1="6" y1="${FLOOR_Y}" x2="214" y2="${FLOOR_Y}" stroke="${WHISKER}" stroke-width="1.2" opacity=".5"/>` +
      `<g>${toy}${swing(1.2)}</g>` +
      // reared up on her back feet; once a loop she springs at the toy
      `<g transform="translate(82 76)"><g>` +
      `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;18 -26;30 0;0 0" keyTimes="0;.72;.8;.88;1" dur="${loop}s" repeatCount="indefinite"/>` +
      `<g transform="rotate(-24 -14 20)">${sideCat(0)}${paw}</g></g></g>`,
    -30,
  )
})()

export const SVGS: Record<Mood, { source: string; alt: string }> = {
  napping: { source: NAPPING, alt: 'Sabrina, a black cat, curled up asleep' },
  stretching: { source: STRETCHING, alt: 'Sabrina sitting up with a big yawn' },
  wheel: { source: WHEEL, alt: 'Sabrina running on her cat wheel' },
  playing: { source: PLAYING, alt: 'Sabrina reared up, batting at a toy on a string' },
  wandering: {
    source: WANDERING,
    alt: 'Sabrina wandering round a little room, hopping on a couch, a table and a chair',
  },
}

// The terminal has no SVG: one line of kaomoji each. Every face keeps its ^ ears
// and a cat mouth, or she stops reading as a cat.
export const KAOMOJI: Record<Mood, string> = {
  napping: '(=^ᵕ ω ᵕ^=) ᶻᶻ',
  stretching: '～(=^‥^)ノ  *yawn*',
  wheel: '◜(=^･ω･^=)◞ ⟳',
  playing: '(=^･ω･^=)ﾉ彡 ~✿',
  wandering: 'ฅ(=^･ω･^=)ฅ →',
}

export const CAPTIONS: Record<Mood, string> = {
  napping: 'Sabrina is napping.',
  stretching: 'Sabrina stretches and yawns.',
  wheel: 'Sabrina is running on her wheel!',
  playing: 'Sabrina is playing with her toy!',
  wandering: 'Sabrina is wandering about.',
}

/** Every mood is drawn this tall in the band, so the band never changes size. */
export const BAND_HEIGHT_PX = 120

// ---- Reactions to the Pet button --------------------------------------------

export type Reaction = 'purr' | 'annoyed' | 'away' | 'bat'

// Sitting up, facing you. `tail` is an animateTransform for the tail, about its
// root at (84, 104); `extra` is drawn last, over her.
function sitting(eyes: Eyes, mouth: string, tail: string, extra = '') {
  return (
    `<g>${limb('M84 104 C108 102 110 78 98 68', 6)}${tail}</g>` +
    `<ellipse cx="62" cy="88" rx="26" ry="22" ${furred}/>` +
    `<ellipse cx="53" cy="109" rx="6.5" ry="4.2" ${furred}/><ellipse cx="71" cy="109" rx="6.5" ry="4.2" ${furred}/>` +
    head(62, 50, eyes, mouth) +
    extra
  )
}

const tailSway = (values: string, dur: number) =>
  `<animateTransform attributeName="transform" type="rotate" values="${values
    .split(';')
    .map(a => `${a} 84 104`)
    .join(';')}" dur="${dur}s" repeatCount="indefinite"/>`

const heart = (x: number, begin: number) =>
  `<path d="M0 3 C-6 -2 -4 -7 0 -4 C4 -7 6 -2 0 3 Z" fill="${PINK}" opacity="0">` +
  `<animate attributeName="opacity" values="0;1;0" dur="2.4s" begin="${begin}s" repeatCount="indefinite"/>` +
  `<animateTransform attributeName="transform" type="translate" values="${x} 52;${x + 6} 8" dur="2.4s" begin="${begin}s" repeatCount="indefinite"/></path>`

const PURR = svg(
  150,
  118,
  // a contented rumble: the whole cat buzzes very slightly
  `<g><animateTransform attributeName="transform" type="translate" values="0 0;.7 0;0 0;-.7 0;0 0" dur=".22s" repeatCount="indefinite"/>` +
    sitting('happy', '', tailSway('0;-6;0', 2.2)) +
    `</g>` +
    heart(104, 0) +
    heart(118, 0.8) +
    heart(96, 1.6) +
    `<text x="102" y="74" font-family="sans-serif" font-style="italic" font-size="11" fill="${LINE}">prrr` +
    `<animate attributeName="opacity" values=".3;1;.3" dur="1.2s" repeatCount="indefinite"/></text>`,
)

const ANNOYED = svg(
  150,
  118,
  sitting(
    'grumpy',
    `<path d="M57 60.5 L67 60.5" stroke="${LINE}" stroke-width="1.3" stroke-linecap="round"/>`,
    // the flick: sharp, irritated lashes
    tailSway('0;-28;8;-28;0', 0.55),
    `<text x="98" y="30" font-family="sans-serif" font-weight="bold" font-size="13" fill="${LINE}">hmph</text>`,
  ),
)

const pawPrint = (x: number, y: number, opacity: number) =>
  `<g transform="translate(${x} ${y}) rotate(90)" fill="${WHISKER}" opacity="${opacity}">` +
  `<ellipse cx="0" cy="2" rx="3.2" ry="2.6"/><circle cx="-3" cy="-2.2" r="1.2"/><circle cx="0" cy="-3.4" r="1.2"/><circle cx="3" cy="-2.2" r="1.2"/></g>`

const AWAY = svg(
  220,
  128,
  `<line x1="6" y1="${FLOOR_Y}" x2="214" y2="${FLOOR_Y}" stroke="${WHISKER}" stroke-width="1.2" opacity=".5"/>` +
    // her trail out of the band, freshest at the edge she left by
    [30, 56, 82, 108, 134, 160, 186]
      .map((x, i) => pawPrint(x, i % 2 ? 84 : 90, 0.15 + i * 0.12))
      .join(''),
  -30,
)

// ---- Cat moments ------------------------------------------------------------

// Batting at the cursor: sitting up, wide awake, one paw swiping at a blinking
// text cursor that jolts when she connects.
const BAT = svg(
  150,
  118,
  sitting(
    'open',
    '',
    tailSway('0;-14;0', 0.9),
    `<g>${limb('M76 80 L100 64', 5)}<circle cx="100" cy="64" r="3.6" fill="${FUR}" stroke="${RIM}" stroke-width="1"/>` +
      `<animateTransform attributeName="transform" type="rotate" values="30 76 80;-12 76 80;30 76 80" keyTimes="0;.3;1" dur=".9s" repeatCount="indefinite"/></g>` +
      `<rect x="112" y="48" width="3" height="22" fill="${LINE}">` +
      `<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.5;.5;1" dur=".9s" repeatCount="indefinite"/>` +
      `<animateTransform attributeName="transform" type="translate" values="0 0;0 0;7 -2;0 0" keyTimes="0;.28;.36;1" dur=".9s" repeatCount="indefinite"/></rect>`,
  ),
)

/** Perched on Claude's thinking line: a loaf with her tail hanging over the edge. */
export const PERCH = {
  source: svg(
    104,
    58,
    `<g>${limb('M80 42 C88 46 88 54 84 58', 4)}` +
      `<animateTransform attributeName="transform" type="rotate" values="0 80 42;-18 80 42;0 80 42" dur="2.4s" repeatCount="indefinite"/></g>` +
      `<ellipse cx="56" cy="38" rx="28" ry="13" ${furred}/>` +
      `<g transform="translate(30 30) scale(.62) translate(-30 -30)">${head(30, 30, 'open')}</g>`,
    -8,
  ),
  alt: "Sabrina perched on Claude's thinking line, tail dangling",
  heightPx: 34,
}

export const PERCH_KAOMOJI = 'ฅ(=^･ω･^=)ฅ'
export const PERCHED_CAPTION = "Sabrina is sitting on Claude's work."

// ---- What each reaction looks like (after every drawing it names) -----------

export const REACTION_SVGS: Record<Reaction, { source: string; alt: string }> = {
  purr: { source: PURR, alt: 'Sabrina purring happily, eyes shut, hearts floating up' },
  annoyed: { source: ANNOYED, alt: 'Sabrina glaring, her tail flicking in annoyance' },
  away: { source: AWAY, alt: 'An empty floor with paw prints leading away' },
  bat: { source: BAT, alt: 'Sabrina swatting at a blinking text cursor' },
}

export const REACTION_KAOMOJI: Record<Reaction, string> = {
  purr: '(=^ᵕᴗᵕ^=) ♡ prrr',
  annoyed: '(=^｀ω´^=) hmph ~',
  away: '  ฅ  ฅ  ฅ →',
  bat: '(=^ΦωΦ^=)ﾉ彡 |',
}

export const REACTION_CAPTIONS = {
  purr: 'Sabrina purrs.',
  annoyed: 'Sabrina flicks her tail. Hmph.',
  away: "Sabrina has stalked off. She'll be back.",
  bat: 'Sabrina bats at your typing!',
  ignore: 'Sabrina ignores you.',
  back: 'Sabrina strolls back in, tail high.',
} as const
