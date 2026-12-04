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

const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`

// Front-facing head, centred on (cx, cy); eyes 'open' or 'shut'.
function head(cx: number, cy: number, eyes: 'open' | 'shut', mouth = '') {
  const ears =
    `<path d="M${cx - 19} ${cy - 10} L${cx - 20} ${cy - 30} L${cx - 4} ${cy - 18} Z" ${furred}/>` +
    `<path d="M${cx + 19} ${cy - 10} L${cx + 20} ${cy - 30} L${cx + 4} ${cy - 18} Z" ${furred}/>` +
    `<path d="M${cx - 16} ${cy - 14} L${cx - 16.5} ${cy - 25} L${cx - 8} ${cy - 18} Z" fill="${PINK}" opacity=".75"/>` +
    `<path d="M${cx + 16} ${cy - 14} L${cx + 16.5} ${cy - 25} L${cx + 8} ${cy - 18} Z" fill="${PINK}" opacity=".75"/>`
  const face =
    eyes === 'open'
      ? [-9, 9]
          .map(
            dx =>
              `<ellipse cx="${cx + dx}" cy="${cy}" rx="4.8" ry="5.8" fill="${EYE}"/>` +
              `<ellipse cx="${cx + dx}" cy="${cy + 0.5}" rx="1.7" ry="4.2" fill="${PUPIL}"/>` +
              `<circle cx="${cx + dx + 1.6}" cy="${cy - 2}" r="1.3" fill="#fff"/>`,
          )
          .join('')
      : `<path d="M${cx - 14} ${cy + 1} Q${cx - 9} ${cy + 5} ${cx - 4} ${cy + 1}" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>` +
        `<path d="M${cx + 4} ${cy + 1} Q${cx + 9} ${cy + 5} ${cx + 14} ${cy + 1}" fill="none" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>`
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
  const cx = 78
  const cy = 64
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + 50 * Math.cos(a)).toFixed(1)}" y2="${(cy + 50 * Math.sin(a)).toFixed(1)}" stroke="${WHISKER}" stroke-width="1.6"/>`
  }).join('')

  return svg(
    156,
    134,
    `<path d="M${cx} ${cy} L52 128 M${cx} ${cy} L104 128 M40 128 L116 128" stroke="${RIM}" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="${cx}" cy="${cy}" r="56" fill="${WHISKER}" fill-opacity=".08" stroke="${WHISKER}" stroke-width="5"/>` +
      // spokes and tread turn together, clockwise, as her running pushes them
      `<g>${spokes}<circle cx="${cx}" cy="${cy}" r="52" fill="none" stroke="${LINE}" stroke-width="2" stroke-dasharray="3 7"/>` +
      `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="1.6s" repeatCount="indefinite"/></g>` +
      `<circle cx="${cx}" cy="${cy}" r="5" fill="${RIM}"/>` +
      `<g transform="translate(${cx} 100) scale(.78)"><g>${sideCat(0.36)}` +
      `<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur=".36s" repeatCount="indefinite"/></g></g>`,
  )
})()

const WANDERING = svg(
  420,
  84,
  `<line x1="8" y1="76" x2="412" y2="76" stroke="${WHISKER}" stroke-width="1" stroke-dasharray="2 6" opacity=".6"/>` +
    // across and back over 10s, turning round at each end, with a hop each way
    `<g><animateTransform attributeName="transform" type="translate" values="50 54;370 54;370 54;50 54;50 54" keyTimes="0;.45;.5;.95;1" dur="10s" repeatCount="indefinite"/>` +
    `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -16;0 0;0 0;0 -16;0 0;0 0" keyTimes="0;.2;.24;.28;.7;.74;.78;1" dur="10s" repeatCount="indefinite"/>` +
    `<g><animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1" keyTimes="0;.475;.975" calcMode="discrete" dur="10s" repeatCount="indefinite"/>` +
    sideCat(0.6) +
    `</g></g></g>`,
)

export const SVGS: Record<Mood, { source: string; alt: string }> = {
  napping: { source: NAPPING, alt: 'Sabrina, a black cat, curled up asleep' },
  stretching: { source: STRETCHING, alt: 'Sabrina sitting up with a big yawn' },
  wheel: { source: WHEEL, alt: 'Sabrina running on her cat wheel' },
  wandering: { source: WANDERING, alt: 'Sabrina wandering back and forth' },
}

// The terminal has no SVG: one line of kaomoji each.
export const KAOMOJI: Record<Mood, string> = {
  napping: '(=ᵕ‿ᵕ=)ᶻᶻ',
  stretching: '～(=^‥^)ノ  *yawn*',
  wheel: '◜(=^･ω･^=)◞ ⟳',
  wandering: 'ฅ(=^･ω･^=)ฅ →',
}

export const CAPTIONS: Record<Mood, string> = {
  napping: 'Sabrina is napping.',
  stretching: 'Sabrina stretches and yawns.',
  wheel: 'Sabrina is running on her wheel!',
  wandering: 'Sabrina is wandering about.',
}
