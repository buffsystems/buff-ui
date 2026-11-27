// The fonts of the app's page, for a chat plugin's frame (#595). A frame fetches nothing, so the
// faces the page paints with are read once — their `@font-face` rules found in the page's
// stylesheets, their files turned into data — and written into every frame's page. A font the
// person set by name (a system font) has no face to carry: the frame finds it on the device.
import type { PageFonts } from '../../shared/plugin-frame/index.ts'

const unquote = (text: string) => text.trim().replace(/^['"]|['"]$/g, '')
const firstFamily = (stack: string) => unquote(stack.split(',')[0] ?? '')

/** One face as a rule a frame can use: the same descriptors, the file as data. */
export function faceRule(face: {
  family: string
  weight: string
  style: string
  mime: string
  base64: string
}): string {
  return (
    `@font-face{font-family:'${face.family.replace(/['\\]/g, '')}';` +
    `src:url(data:${face.mime};base64,${face.base64});` +
    `font-weight:${face.weight || 'normal'};font-style:${face.style || 'normal'}}`
  )
}

async function base64Of(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  for (let at = 0; at < bytes.length; at += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(binary)
}

function faceRulesOf(family: string): CSSFontFaceRule[] {
  const found: CSSFontFaceRule[] = []
  for (const sheet of [...document.styleSheets]) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue // A stylesheet of another origin keeps its rules to itself.
    }
    for (const rule of [...rules])
      if (
        typeof CSSFontFaceRule !== 'undefined' &&
        rule instanceof CSSFontFaceRule &&
        unquote(rule.style.getPropertyValue('font-family')) === family
      )
        found.push(rule)
  }
  return found
}

async function embedded(rule: CSSFontFaceRule): Promise<string> {
  const address = /url\(\s*(['"]?)(.*?)\1\s*\)/.exec(rule.style.getPropertyValue('src'))?.[2]
  if (!address) return ''
  const base = rule.parentStyleSheet?.href ?? document.baseURI
  const response = await fetch(new URL(address, base))
  if (!response.ok) return ''
  const blob = await response.blob()
  return faceRule({
    family: unquote(rule.style.getPropertyValue('font-family')),
    weight: rule.style.getPropertyValue('font-weight'),
    style: rule.style.getPropertyValue('font-style'),
    mime: blob.type || 'font/woff2',
    base64: await base64Of(blob),
  })
}

const cache = new Map<string, Promise<string>>()

/** The page's font stacks as they are computed now. */
export function pageFontStacks(): { sans: string; mono: string } {
  const computed = getComputedStyle(document.documentElement)
  return {
    sans: computed.getPropertyValue('--font-sans').trim(),
    mono: computed.getPropertyValue('--font-mono').trim(),
  }
}

/**
 * The fonts of the page for a frame: the stacks, and the faces of their first families as data.
 * Read once per pair of families; a face that cannot be read is left out, and the frame falls
 * back down the stack.
 */
export function pageFonts(): Promise<PageFonts> {
  const stacks = pageFontStacks()
  const families = [...new Set([firstFamily(stacks.sans), firstFamily(stacks.mono)])].filter(
    Boolean,
  )
  const key = families.join('|')
  const faces =
    cache.get(key) ??
    Promise.all(families.flatMap(faceRulesOf).map((rule) => embedded(rule).catch(() => ''))).then(
      (rules) => rules.join(''),
    )
  cache.set(key, faces)
  return faces.then((text) => ({
    ...(stacks.sans ? { sans: stacks.sans } : {}),
    ...(stacks.mono ? { mono: stacks.mono } : {}),
    ...(text ? { faces: text } : {}),
  }))
}
