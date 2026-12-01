import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { groupPictures } from '../../src/shared/index.ts'
import type { TimelineItem } from '../../src/shared/chat-model.ts'
import { LANDSCAPE, PORTRAIT, SQUARE, STRIP } from '../sample-pictures.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Pictures in a chat on the phone (#1033): small previews of themselves — tiles of one height,
 * wrapping — that open the picture in the file's viewer; a picture without a preview stays a
 * file's card.
 */
const meta = {
  title: 'Mobile/BuffCode/Pictures',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const en = (context: { globals: Record<string, unknown> }) => context.globals.locale === 'en'
const ask = (english: boolean): TimelineItem => ({
  kind: 'user',
  id: 'u1',
  text: english ? 'Draw three covers for the report.' : 'Нарисуй три обложки для отчёта.',
  when: '14:02',
})
const answer = (english: boolean): TimelineItem => ({
  kind: 'assistant',
  id: 'a1',
  markdown: english
    ? 'Three covers are ready. Tell me which one to keep.'
    : 'Три обложки готовы. Скажите, какую оставить.',
})
const picture = (id: string, name: string, preview?: string): TimelineItem => ({
  kind: 'file',
  id,
  path: `pictures/${name}`,
  name,
  mime: 'image/png',
  bytes: 184_000,
  ...(preview ? { preview } : { pending: true }),
})
const screen = (items: TimelineItem[]) => (
  <SessionScreen
    {...base}
    running={false}
    items={groupPictures(items)}
    onOpenSent={() => {}}
    onOpenPicture={() => {}}
  />
)

/** One picture: a tile, not a card. */
export const One: Story = {
  render: (_, context) =>
    screen([ask(en(context)), picture('f1', 'sunset.png', LANDSCAPE), answer(en(context))]),
}

/** A landscape, an upright one and a square: one wrapping row. */
export const Three: Story = {
  render: (_, context) =>
    screen([
      ask(en(context)),
      picture('f1', 'sunset.png', LANDSCAPE),
      picture('f2', 'lighthouse.png', PORTRAIT),
      picture('f3', 'chart.png', SQUARE),
      answer(en(context)),
    ]),
}

/** Previews on their way: the tiles hold their places. */
export const Loading: Story = {
  render: (_, context) =>
    screen([
      ask(en(context)),
      { ...picture('f1', 'sunset.png'), ratio: 1.6 } as TimelineItem,
      { ...picture('f2', 'lighthouse.png'), ratio: 0.75 } as TimelineItem,
      picture('f3', 'chart.png'),
      answer(en(context)),
    ]),
}

/** No preview (too heavy, an unknown format): the picture is a file's card; a document too. */
export const Fallback: Story = {
  render: (_, context) =>
    screen([
      ask(en(context)),
      picture('f1', 'sunset.png', LANDSCAPE),
      {
        kind: 'file',
        id: 'f2',
        path: 'scan-600dpi.tiff',
        name: 'scan-600dpi.tiff',
        mime: 'image/tiff',
        bytes: 48_000_000,
      },
      {
        kind: 'file',
        id: 'f3',
        path: 'report.pdf',
        name: 'report-october.pdf',
        mime: 'application/pdf',
        bytes: 1_240_000,
        note: en(context) ? 'The October report' : 'Отчёт за октябрь',
      },
      answer(en(context)),
    ]),
}

/** The person's own pictures: the same tiles inside their message; a strip is cut to a tile. */
export const SentByPerson: Story = {
  render: (_, context) =>
    screen([
      {
        kind: 'user',
        id: 'u1',
        text: en(context) ? 'What is in these photos?' : 'Что на этих снимках?',
        when: '14:02',
        attachments: [
          { id: 'p1', name: 'photo-1.png', size: 90_000, kind: 'image', preview: PORTRAIT },
          { id: 'p2', name: 'photo-2.png', size: 90_000, kind: 'image', preview: STRIP },
          { id: 'p3', name: 'notes.pdf', size: 12_000, kind: 'file' },
        ],
      },
      answer(en(context)),
    ]),
}
