/*
  The page a client puts into a plugin's frame (#595, #980): its content policy, the design
  system as CSS custom properties, the bridge, then the plugin's own view. The same text goes
  into an iframe's `srcdoc` and into a phone's web view.
*/
import { luminance } from '../../tokens/contrast.ts'
import { cssVarName } from '../../tokens/css.ts'
import { tokens } from '../../tokens/tokens.ts'
import type { Palette } from '../../tokens/tokens.ts'
import { BRIDGE } from './bridge.ts'
import { KIT_CSS } from './kit.gen.ts'
import type { HostContext, Theme } from './protocol.ts'

/**
 * A plugin may load what it needs from any address (#991): a library from a CDN, a picture,
 * a font, data by `fetch`. It may not leave its page — forms post nowhere, a `<base>` changes
 * nothing, and the app's page lets a frame hold only what the app wrote into it.
 */
export const FRAME_POLICY = [
  "default-src 'none'",
  "script-src * 'unsafe-inline' 'unsafe-eval' data: blob:",
  "style-src * 'unsafe-inline' data: blob:",
  'img-src * data: blob:',
  'font-src * data: blob:',
  'media-src * data: blob:',
  'connect-src * data: blob:',
  'worker-src * data: blob:',
  "form-action 'none'",
  "base-uri 'none'",
].join('; ')

const CHART_SLOTS = 8

/**
 * The fonts the app paints with, when they are not the design system's own: the font stacks as
 * CSS values, and the faces themselves as `@font-face` rules whose sources are data — the app's
 * own font files are not at an address the frame can reach, so they come inside its page.
 */
export type PageFonts = { sans?: string; mono?: string; faces?: string }

/**
 * Whether a palette is a light or a dark one, by its page colour. A plugin is told this only to
 * set the browser's own controls right; everything it paints comes from the variables.
 */
export function schemeOf(palette: Palette): Theme {
  return /^#[0-9a-f]{6}$/i.test(palette.background) && luminance(palette.background) < 0.3
    ? 'dark'
    : 'light'
}

/**
 * The design system for a plugin, from the palette of whatever theme the app paints now — a
 * plugin never learns a theme's name, so a third theme needs nothing from its author. Names
 * follow MCP Apps where it has them, so a view written for another host looks right here;
 * `--chart-1…8` is the categorical palette in its fixed order, `--chart-grid` and
 * `--chart-axis` the quiet lines of a plot.
 */
export function pluginVariables(palette: Palette, fonts: PageFonts = {}): Record<string, string> {
  const p = palette
  const font = (face: { family: string; fallback: string }) => `'${face.family}', ${face.fallback}`
  const chart = Object.fromEntries(
    Array.from({ length: CHART_SLOTS }, (_, index) => [
      `--chart-${index + 1}`,
      p[`chart${index + 1}` as keyof Palette],
    ]),
  )
  // The design system's own names first: its component classes inside the frame read these.
  const native = Object.fromEntries(
    Object.entries(p).map(([token, value]) => [`--${cssVarName(token)}`, value]),
  )
  return {
    ...native,
    '--radius': tokens.radius,
    '--radius-sm': `calc(${tokens.radius} - 4px)`,
    '--radius-md': `calc(${tokens.radius} - 2px)`,
    '--radius-lg': tokens.radius,
    '--radius-xl': `calc(${tokens.radius} + 4px)`,
    '--control-h': `${tokens.control.fine / 16}rem`,
    '--color-background-primary': p.background,
    '--color-background-secondary': p.muted,
    '--color-background-tertiary': p.muted2,
    '--color-background-inverse': p.foreground,
    '--color-background-info': p.brandSoft,
    '--color-background-success': p.successSoft,
    '--color-background-warning': p.warningSoft,
    '--color-background-danger': p.destructiveSoft,
    '--color-text-primary': p.foreground,
    '--color-text-secondary': p.fg2,
    '--color-text-tertiary': p.mutedForeground,
    '--color-text-inverse': p.background,
    '--color-text-info': p.brandSoftForeground,
    '--color-text-success': p.successSoftForeground,
    '--color-text-warning': p.warningSoftForeground,
    '--color-text-danger': p.destructiveSoftForeground,
    '--color-border-primary': p.border,
    '--color-border-secondary': p.borderStrong,
    '--color-ring-primary': p.ring,
    '--color-accent': p.primary,
    '--color-accent-hover': p.primaryHover,
    '--color-accent-text': p.primaryForeground,
    '--font-sans': fonts.sans || font(tokens.fonts.sans),
    '--font-mono': fonts.mono || font(tokens.fonts.mono),
    '--border-radius-sm': `calc(${tokens.radius} - 4px)`,
    '--border-radius-md': `calc(${tokens.radius} - 2px)`,
    '--border-radius-lg': tokens.radius,
    ...chart,
    '--chart-grid': p.border,
    '--chart-axis': p.borderStrong,
  }
}

/** What a plugin is told about the client around it. */
export function hostContext(input: {
  palette: Palette
  locale: string
  fonts?: PageFonts
  state?: unknown
}): HostContext {
  return {
    theme: schemeOf(input.palette),
    locale: input.locale,
    styles: { variables: pluginVariables(input.palette, input.fonts) },
    ...(input.state === undefined ? {} : { state: input.state }),
  }
}

const escapeAttribute = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/**
 * The whole page for a frame. The variables are written into the page as well as sent by the
 * protocol, so the first paint already has the theme. The view comes last: nothing in it can
 * loosen the policy above it.
 */
export function pluginPage(input: {
  view: string
  palette: Palette
  locale: string
  fonts?: PageFonts
}): string {
  const scheme = schemeOf(input.palette)
  // A face's rule is the app's own text, but it sits in a <style>: nothing in it may close one.
  const faces = (input.fonts?.faces ?? '').replace(/<\/style/gi, '')
  const variables = Object.entries(pluginVariables(input.palette, input.fonts))
    .map(([name, value]) => `${name}:${value}`)
    .join(';')
  return [
    '<!doctype html>',
    `<html lang="${escapeAttribute(input.locale)}" data-theme="${scheme}"${scheme === 'dark' ? ' class="dark"' : ''}>`,
    '<head>',
    '<meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(FRAME_POLICY)}">`,
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    // The variables, then the design system's components: what the plugin writes after them wins.
    `<style>${faces}:root{${variables};color-scheme:${scheme}}${KIT_CSS}</style>`,
    `<script>${BRIDGE}</script>`,
    '</head>',
    '<body>',
    input.view,
    '</body>',
    '</html>',
  ].join('\n')
}
