/*
  The design system inside a chat plugin's frame (#595): the very component classes the apps
  use — buttons, tables, badges, cards, callouts, fields, skeletons — so a plugin's controls are
  the app's controls, in every theme, without its author copying a single size or colour.
  `scripts/gen-css.ts` gathers the stylesheets into `kit.gen.ts` (`make gen`); a test keeps the
  two in step. A phone's web view and a browser's frame get the same text.
*/

/** The component stylesheets of `styles/components/` a plugin may use, in cascade order. */
export const KIT_SOURCES = [
  'button',
  'badge',
  'chip',
  'card',
  'surface',
  'data',
  'field',
  'radio',
  'controls',
  'usage',
  'misc',
  'shimmer',
] as const

/**
 * The page's own defaults, layered under the components and under anything the plugin writes:
 * the app's type on a transparent surface, thin scrollbars, a visible focus, and no motion for
 * a person who asked for none.
 */
export const KIT_BASE = `
@layer base, components;
@layer base {
  *, *::before, *::after { box-sizing: border-box; }
  * { border-color: var(--border); scrollbar-width: thin; scrollbar-color: var(--border) transparent; }
  *::-webkit-scrollbar { width: 10px; height: 10px; }
  *::-webkit-scrollbar-thumb { background-color: var(--border); border-radius: 999px; border: 2px solid transparent; background-clip: content-box; }
  html, body { margin: 0; padding: 0; background: transparent; overflow-x: hidden; }
  body { color: var(--foreground); font-family: var(--font-sans); font-size: 14px; line-height: 1.5; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; -webkit-text-size-adjust: 100%; }
  ::selection { background-color: var(--accent); color: var(--accent-foreground); }
  a { color: var(--primary); }
  [hidden] { display: none !important; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }
}
`

/**
 * What a frame changes in the components themselves, so it comes after them in their layer:
 * a focus ring drawn inside the element — a frame ends where its content ends, and a ring
 * outside would be cut — and tap-sized small controls under a finger.
 */
export const KIT_TAIL = `
@layer components {
  :focus-visible, .ui-btn:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
  @media (pointer: coarse) { .ui-btn--sm, .ui-chip, .ui-segmented__item { min-height: 2.75rem; } }
}
`

/** One stylesheet's text without comments and spare whitespace. */
export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim()
}

/** The kit's whole text from the component stylesheets, by name. */
export function buildKit(read: (name: (typeof KIT_SOURCES)[number]) => string): string {
  return (
    minifyCss(KIT_BASE) +
    KIT_SOURCES.map((name) => minifyCss(read(name))).join('') +
    minifyCss(KIT_TAIL)
  )
}
