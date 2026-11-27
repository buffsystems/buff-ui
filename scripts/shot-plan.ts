// What `make shots` photographs (#969): the viewports, the language and theme variants, and
// where each picture goes. Pure — the runner (story-shots.ts) drives the browser.

export interface Viewport {
  name: string
  width: number
  height: number
  /** A finger, not a mouse: `pointer: coarse`, no hover. */
  touch: boolean
}

export const VIEWPORTS: Viewport[] = [
  { name: 'desktop', width: 1440, height: 900, touch: false },
  { name: 'tablet-landscape', width: 1180, height: 820, touch: true },
  { name: 'tablet-portrait', width: 820, height: 1180, touch: true },
  { name: 'phone', width: 390, height: 844, touch: true },
]

/** Short windows (#969): a small laptop and a phone held sideways — where a dialog must scroll. */
export const SHORT_VIEWPORTS: Viewport[] = [
  { name: 'laptop-short', width: 1366, height: 600, touch: false },
  { name: 'phone-landscape', width: 844, height: 390, touch: true },
]

export interface Variant {
  lang: 'ru' | 'en'
  theme: 'light' | 'dark'
}

export const VARIANTS: Variant[] = [
  { lang: 'ru', theme: 'light' },
  { lang: 'ru', theme: 'dark' },
  { lang: 'en', theme: 'light' },
  { lang: 'en', theme: 'dark' },
]

export function shotPath(story: string, viewport: string, v: Variant): string {
  return `${story}/${viewport}-${v.lang}-${v.theme}.png`
}

export function shotUrl(origin: string, story: string, v: Variant): string {
  return `${origin}/iframe.html?id=${story}&viewMode=story&globals=locale:${v.lang};theme:${v.theme}`
}

interface StoryIndex {
  entries: Record<string, { id: string; type: string }>
}

/** The story ids that start with one of the prefixes (all of them when none is given), sorted. */
export function pickStories(index: StoryIndex, prefixes: readonly string[]): string[] {
  return Object.values(index.entries)
    .filter((entry) => entry.type === 'story')
    .map((entry) => entry.id)
    .filter((id) => prefixes.length === 0 || prefixes.some((prefix) => id.startsWith(prefix)))
    .sort()
}
