/** @jsxRuntime automatic */
import { useContext } from 'react'
import { ScrollView, View } from 'react-native'
import { CodeBlock } from './Code.tsx'
import {
  columnWidths,
  headingAnchors,
  parseMarkdown,
  splitDisplay,
  type Block,
} from './markdown.ts'
import { BlockMath } from './Math.tsx'
import { useNativePlugins } from './plugin/host.tsx'
import { NativePluginFrame } from './plugin/PluginFrame.tsx'
import { Picture } from './Picture.tsx'
import { ProseAnchorsContext } from './prose-anchors.tsx'
import {
  InlineSpans,
  isFlow,
  ProseMathContext,
  SelectableFlow,
  type FlowBlock,
} from './SelectableFlow.tsx'
import { Text } from './Text.tsx'
import { ProseMarksContext, type ProseMarks } from './prose-marks.tsx'
import { useTheme } from './theme.tsx'
import { withClosedTail } from '../shared/open-tail.ts'

/**
 * Inline text of a table cell or a quote — selectable, like every word of prose (#696); a header
 * cell is `strong`, its links and emphasis read as in any other cell (#977).
 */
function Inline({ text, tone, strong }: { text: string; tone?: 'fg' | 'fg2'; strong?: boolean }) {
  const math = useContext(ProseMathContext)
  const line = (part: string, key?: number) => (
    <Text
      key={key}
      tone={tone}
      selectable
      {...(strong ? { style: { fontWeight: '600' as const } } : {})}
    >
      <InlineSpans text={part} />
    </Text>
  )
  // A formula set apart inside the cell or the quote (#1038) is a box between its texts.
  const parts = math ? splitDisplay(text) : []
  if (!parts.some((p) => p.kind === 'math')) return line(text)
  return (
    <View style={{ gap: 6 }}>
      {parts.map((p, i) =>
        p.kind === 'math' ? <BlockMath key={i} tex={p.tex} source={p.source} /> : line(p.text, i),
      )}
    </View>
  )
}

/** Blocks in order, the runs of running text gathered into one flow each (#947). */
type Piece = { kind: 'flow'; blocks: FlowBlock[]; indent?: true } | Exclude<Block, FlowBlock>

/** `sections`: a heading starts a flow of its own, so its place is known (#1001). */
function pieces(blocks: Block[], { sections = false, growing = false } = {}): Piece[] {
  const out: Piece[] = []
  for (const block of blocks) {
    const last = out[out.length - 1]
    if (!isFlow(block)) out.push(block)
    // What a list item says after a formula that cut it (#1038) stays in the item's indent.
    else if (block.kind === 'paragraph' && block.indent)
      out.push({ kind: 'flow', blocks: [block], indent: true })
    else if (last?.kind === 'flow' && !last.indent && !(sections && block.kind === 'heading'))
      last.blocks.push(block)
    else out.push({ kind: 'flow', blocks: [block] })
  }
  if (!growing) return out
  return out.flatMap((piece): Piece[] =>
    piece.kind === 'flow' && !piece.indent
      ? settledParts(piece.blocks).map((part) => ({ kind: 'flow', blocks: part }))
      : [piece],
  )
}

/** A part of a growing answer this long is not laid out again: a paragraph, or a few short ones. */
const SETTLED_CHARS = 300

const lengthOf = (block: FlowBlock): number =>
  block.kind === 'list' ? block.items.reduce((n, item) => n + item.length, 0) : block.text.length

/**
 * Running text still being written, cut into parts (#1303): what is written stays as it is, and only
 * the last part is laid out again with every word — as one text the whole answer would be, each time
 * longer. Never cut before a heading: its space above is the text's own. A finished answer is one
 * text again, selected from end to end.
 */
export function settledParts(blocks: FlowBlock[]): FlowBlock[][] {
  const parts: FlowBlock[][] = [[]]
  let length = 0
  for (const block of blocks) {
    if (length >= SETTLED_CHARS && block.kind !== 'heading') {
      parts.push([])
      length = 0
    }
    parts.at(-1)!.push(block)
    length += lengthOf(block)
  }
  return parts
}

/** Where the text of a list item starts, past its marker: what stands inside the item lines up with it. */
const ITEM_INDENT = 20

/** The same words, case and spacing aside. */
const same = (a: string, b: string): boolean =>
  a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ')

export interface ProseProps {
  markdown: string
  title?: string
  /** The text is still being written: a code block left open at its end is not whole yet. */
  streaming?: boolean
  /** Names this text among the chat's texts (a message's id): a chat plugin's frame goes by it. */
  textKey?: string
  /** `false` — formulas are not read (#1038): the person's own message is shown as typed. */
  math?: boolean
  /** The attachments of the person's message (#1146): their marks in the text are presses. */
  marks?: ProseMarks
}

/**
  Rendered Markdown for a report, an answer, a knowledge entry. Its headings sit under the
  screen's title, never level with it (#692), and a leading heading that only repeats
  `title` is dropped.
*/
export function Prose({ math = true, marks, ...props }: ProseProps) {
  return (
    <ProseMathContext.Provider value={math}>
      <ProseMarksContext.Provider value={marks ?? null}>
        <ProseBody {...props} math={math} />
      </ProseMarksContext.Provider>
    </ProseMathContext.Provider>
  )
}

function ProseBody({
  markdown,
  title,
  streaming = false,
  textKey,
  math,
}: ProseProps & { math: boolean }) {
  const theme = useTheme()
  const plugins = useNativePlugins()
  // The blocks plugins draw are numbered in their order, as on the web.
  let drawn = 0
  const parsed = parseMarkdown(streaming ? withClosedTail(markdown) : markdown, { math })
  const lead = parsed[0]
  const blocks =
    title && lead?.kind === 'heading' && same(lead.text, title) ? parsed.slice(1) : parsed
  // On a page that scrolls to its headings each section is a flow of its own, its place noted.
  const anchors = useContext(ProseAnchorsContext)
  const headings = blocks.filter((b) => b.kind === 'heading')
  const names = new Map<Block, string>(
    headingAnchors(headings.map((b) => (b.kind === 'heading' ? b.text : ''))).map(
      (anchor, n) => [headings[n]!, anchor] as const,
    ),
  )
  return (
    <View style={{ gap: theme.space(3) }}>
      {pieces(blocks, { sections: !!anchors, growing: streaming }).map((block, i) => {
        switch (block.kind) {
          case 'flow': {
            const anchor = anchors ? names.get(block.blocks[0]!) : undefined
            if (block.indent)
              return (
                <View key={i} style={{ marginLeft: ITEM_INDENT }}>
                  <SelectableFlow blocks={block.blocks} />
                </View>
              )
            return anchor ? (
              <View key={i} onLayout={(e) => anchors!.at(anchor, e.nativeEvent.layout.y)}>
                <SelectableFlow blocks={block.blocks} />
              </View>
            ) : (
              <SelectableFlow key={i} blocks={block.blocks} />
            )
          }
          case 'image':
            return <Picture key={i} src={block.src} alt={block.alt} />
          case 'rule':
            // A thematic break (#948): a hairline in the border's colour, the text's whole width.
            return (
              <View
                key={i}
                testID="prose-rule"
                accessibilityRole="none"
                style={{
                  height: 1,
                  backgroundColor: theme.colors.border,
                  marginVertical: theme.space(1),
                }}
              />
            )
          case 'math':
            return block.indent ? (
              <View key={i} style={{ marginLeft: ITEM_INDENT }}>
                <BlockMath tex={block.tex} source={block.source} open={block.open} />
              </View>
            ) : (
              <BlockMath key={i} tex={block.tex} source={block.source} open={block.open} />
            )
          case 'code': {
            const plugin = block.language ? plugins?.blocks[block.language] : undefined
            if (!plugins || !plugin || !block.language)
              return <CodeBlock key={i} code={block.code} language={block.language} />
            const n = drawn++
            return (
              <NativePluginFrame
                key={`${block.language}:${n}`}
                plugin={plugin}
                host={plugins}
                block={{
                  name: block.language,
                  text: block.code,
                  complete: !block.open || !streaming,
                }}
                {...(textKey ? { frameKey: `${textKey}:${n}` } : {})}
              />
            )
          }
          case 'table': {
            // A phone is narrower than most tables: the table scrolls sideways, the page does not.
            const widths = columnWidths([block.header, ...block.rows])
            return (
              // `flexGrow: 0` — see BlockMath: a sideways scroll box must not grow into spare height.
              <ScrollView
                key={i}
                horizontal
                showsHorizontalScrollIndicator
                testID="prose-table"
                style={{ flexGrow: 0 }}
              >
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.sm,
                  }}
                >
                  {[block.header, ...block.rows].map((row, r) => (
                    <View
                      key={r}
                      style={{
                        flexDirection: 'row',
                        borderTopWidth: r === 0 ? 0 : 1,
                        borderTopColor: theme.colors.border,
                        backgroundColor: r === 0 ? theme.colors.muted : undefined,
                      }}
                    >
                      {row.map((cell, c) => (
                        <View
                          key={c}
                          style={{
                            width: widths[c],
                            paddingVertical: theme.space(1.5),
                            paddingHorizontal: theme.space(2),
                            borderLeftWidth: c === 0 ? 0 : 1,
                            borderLeftColor: theme.colors.border,
                          }}
                        >
                          <Inline text={cell} strong={r === 0} />
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            )
          }
          case 'quote':
            return (
              <View
                key={i}
                style={{
                  borderLeftWidth: 3,
                  borderLeftColor: theme.colors.borderStrong,
                  paddingLeft: theme.space(3),
                }}
              >
                <Inline text={block.text} tone="fg2" />
              </View>
            )
        }
      })}
    </View>
  )
}
