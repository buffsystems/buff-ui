// Pictures for the stories (#1033): drawn here, of known proportions — a landscape, an upright
// one, a square and a long strip.
const svg = (width: number, height: number, body: string): string =>
  'data:image/svg+xml;base64,' +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  )

const sky = (w: number, h: number, a: string, b: string): string =>
  `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>`

/** 1600×1000: hills at sunset. */
export const LANDSCAPE = svg(
  1600,
  1000,
  `${sky(1600, 1000, '#f9c58d', '#f4696b')}<circle cx="1150" cy="420" r="150" fill="#fff3c4"/><path d="M0 720 Q400 480 800 700 T1600 620 V1000 H0Z" fill="#7b4b94"/><path d="M0 840 Q500 640 1000 820 T1600 780 V1000 H0Z" fill="#4a2c6b"/>`,
)

/** 900×1200: a lighthouse at night. */
export const PORTRAIT = svg(
  900,
  1200,
  `${sky(900, 1200, '#16324f', '#2a628f')}<circle cx="680" cy="220" r="70" fill="#f5f0d0"/><path d="M400 1000 L430 380 H500 L530 1000Z" fill="#f2f2f2"/><rect x="420" y="320" width="90" height="60" fill="#ffd166"/><path d="M0 1000 H900 V1200 H0Z" fill="#0b1d2e"/><path d="M430 520 H500 V600 H428Z M424 720 H506 V800 H420Z" fill="#d1495b"/>`,
)

/** 1000×1000: a chart. */
export const SQUARE = svg(
  1000,
  1000,
  `<rect width="1000" height="1000" fill="#f6f7f9"/><g fill="#3a86ff"><rect x="140" y="560" width="120" height="300"/><rect x="340" y="380" width="120" height="480"/><rect x="540" y="460" width="120" height="400"/><rect x="740" y="220" width="120" height="640"/></g><path d="M100 860 H900" stroke="#1f2933" stroke-width="12"/>`,
)

/** 2400×600: a strip longer than a tile may be. */
export const STRIP = svg(
  2400,
  600,
  `${sky(2400, 600, '#bde0fe', '#a2d2ff')}<path d="M0 420 L300 200 L560 400 L900 120 L1300 420 L1700 220 L2100 400 L2400 260 V600 H0Z" fill="#588157"/><path d="M0 500 H2400 V600 H0Z" fill="#344e41"/>`,
)

/** The same file redrawn (#1033): what a rewritten `preview.png` shows after. */
export const REDRAWN = svg(
  1600,
  1000,
  `${sky(1600, 1000, '#caffbf', '#9bf6ff')}<circle cx="420" cy="380" r="150" fill="#ffffff"/><path d="M0 760 Q500 560 1000 740 T1600 700 V1000 H0Z" fill="#2d6a4f"/>`,
)
