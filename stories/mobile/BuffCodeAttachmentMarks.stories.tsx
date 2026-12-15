import type { Meta, StoryObj } from '@storybook/react-vite'
import { SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import type { Attachment } from '../../src/native/model.ts'
import { LANDSCAPE, PORTRAIT } from '../sample-pictures.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Attachments in their places on the phone (#1146): a mark — «[Картинка 1]» — stands in the
 * words where the picture, the file or the folded paste was put; the chip above the box and the
 * tile in the sent message carry its number; a tap on a mark in a sent message opens what it names.
 */
const meta = {
  title: 'Mobile/BuffCode/Attachment marks',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const TEXT =
  'На [Картинка 1] кнопка «Оплатить» уезжает под клавиатуру, а на [Картинка 2] — уже нормально. Сверь с макетом [Файл 3: checkout-v4.pdf] и посмотри лог [Текст 4: 120 строк].'

/** The draft in the box: short enough to stand whole in it. */
const DRAFT =
  'На [Картинка 1] кнопка уезжает, на [Картинка 2] — нет. Сверь с [Файл 3: checkout-v4.pdf] и логом [Текст 4: 120 строк].'

const ATTACHED: Attachment[] = [
  { id: '1', mark: 1, name: 'IMG_2041.png', size: 421_888, kind: 'image', preview: PORTRAIT },
  { id: '2', mark: 2, name: 'IMG_2042.png', size: 407_552, kind: 'image', preview: LANDSCAPE },
  { id: '3', mark: 3, name: 'checkout-v4.pdf', size: 1_258_291, kind: 'file' },
  {
    id: '4',
    mark: 4,
    name: 'Вставленный текст',
    size: 6_144,
    kind: 'text',
    lines: 120,
    text: 'E/ReactNativeJS: ResizeObserver loop completed with undelivered notifications.',
  },
]

const chat = {
  ...base,
  running: false,
  onAttach: () => {},
  onRemoveAttachment: () => {},
}

/** The box with a draft: the marks tinted in the text, the chips numbered the same. */
export const Draft: Story = {
  render: () => (
    <SessionScreen {...chat} items={base.items.slice(0, 1)} prompt={DRAFT} attachments={ATTACHED} />
  ),
}

/** The sent message: marks are taps, the pictures and the files under it carry the numbers. */
export const Sent: Story = {
  render: () => (
    <SessionScreen
      {...chat}
      items={[
        { kind: 'user', id: 'u', text: TEXT, when: '14:31', attachments: ATTACHED },
        {
          kind: 'assistant',
          id: 'a',
          markdown:
            'На **картинке 1** кнопку перекрывает клавиатура: контейнер не учитывает её высоту. На **картинке 2** её поднимает отступ из макета (стр. 3 в `checkout-v4.pdf`). В логе (**текст 4**, строка 87) — `ResizeObserver loop` при повороте экрана. Поправлю отступ и пересчёт высоты.',
        },
      ]}
    />
  ),
}
