// Regenerates the token stylesheets from src/tokens/tokens.ts (#561). Run via `make gen`.
import { readFileSync, writeFileSync } from 'node:fs'
import { buildKit } from '../src/shared/plugin-frame/kit.ts'
import { tailwindThemeCss, tokens, tokensCss } from '../src/tokens/index.ts'

writeFileSync(new URL('../styles/tokens.css', import.meta.url), tokensCss(tokens))
writeFileSync(new URL('../styles/theme.css', import.meta.url), tailwindThemeCss(tokens))

// The design system for a chat plugin's frame (#595): the component stylesheets as one text.
const kit = buildKit((name) =>
  readFileSync(new URL(`../styles/components/${name}.css`, import.meta.url), 'utf8'),
)
writeFileSync(
  new URL('../src/shared/plugin-frame/kit.gen.ts', import.meta.url),
  `// GENERATED from styles/components/*.css by \`make gen\` — do not edit by hand (#595).\n` +
    `export const KIT_CSS = ${JSON.stringify(kit)}\n`,
)
