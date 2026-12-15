import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import {
  AttachmentChips,
  Chip,
  Composer,
  IconButton,
  PictureTiles,
  SendButton,
  Tooltip,
  Turn,
  UserMessage,
  useLocale,
} from '../../src/react/index.ts'
import type { Locale } from '../../src/shared/locale.ts'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import {
  Answer,
  ChatDemo,
  Reply,
  Summary,
  UserActions,
  useTranscriptWords,
} from './TranscriptDemo.tsx'
import { LANDSCAPE, PORTRAIT } from '../sample-pictures.ts'

/**
 * Attachments in their places (#1146): a picture, a file or a folded paste stands in the words as
 * a mark — «[Картинка 1]» — numbered in the message; the chip above the box and the tile under
 * the sent message carry the same number, and a press on a mark in a sent message opens what it
 * names. The same marks on the web, in the desktop window, in the console and on the phone.
 */
const meta = {
  title: 'Chat/Attachment marks',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const WORDS: Record<
  Locale,
  {
    draft: string
    answer: string
    pasted: string
    lines: string
    attachments: string
    remove: string
    open: string
    pictures: string
    openPicture: string
  }
> = {
  ru: {
    draft:
      'На [Картинка 1] кнопка «Оплатить» уезжает под клавиатуру, а на [Картинка 2] — уже нормально. Сверь с макетом [Файл 3: checkout-v4.pdf] и посмотри лог [Текст 4: 120 строк] — там ошибка при повороте экрана.',
    answer:
      'На **картинке 1** кнопка перекрыта, потому что контейнер не учитывает высоту клавиатуры. На **картинке 2** её поднимает отступ из макета (стр. 3 в `checkout-v4.pdf`). В логе (**текст 4**, строка 87) — `ResizeObserver loop` при повороте экрана. Поправлю отступ и пересчёт высоты.',
    pasted: 'Вставленный текст',
    lines: '120 строк',
    attachments: 'Прикреплённые файлы',
    remove: 'Убрать {name}',
    open: 'Открыть {name}',
    pictures: 'Картинки',
    openPicture: 'Открыть картинку',
  },
  en: {
    draft:
      'In [Image 1] the «Pay» button slides under the keyboard, while in [Image 2] it is fine. Check it against the mock-up [File 3: checkout-v4.pdf] and look at the log [Text 4: 120 lines] — it fails when the screen turns.',
    answer:
      'In **image 1** the button is covered because the container ignores the keyboard height. In **image 2** the mock-up margin lifts it (page 3 of `checkout-v4.pdf`). The log (**text 4**, line 87) has a `ResizeObserver loop` on rotation. I will fix the margin and the height update.',
    pasted: 'Pasted text',
    lines: '120 lines',
    attachments: 'Attached files',
    remove: 'Remove {name}',
    open: 'Open {name}',
    pictures: 'Pictures',
    openPicture: 'Open picture',
  },
}

const HELD = new Set([1, 2, 3, 4])
const noop = () => undefined

function useWords() {
  return WORDS[useLocale()]
}

/** The chips above the box: each with the number of its mark. */
function Chips({ removable }: { removable: boolean }) {
  const w = useWords()
  return (
    <AttachmentChips
      label={w.attachments}
      removeLabel={w.remove}
      {...(removable ? { onRemove: noop } : { openLabel: w.open, onOpen: noop })}
      items={[
        { id: '1', mark: 1, name: 'IMG_2041.png', size: '412 KB', kind: 'image', thumb: PORTRAIT },
        { id: '2', mark: 2, name: 'IMG_2042.png', size: '398 KB', kind: 'image', thumb: LANDSCAPE },
        { id: '3', mark: 3, name: 'checkout-v4.pdf', size: '1.2 MB', kind: 'file' },
        { id: '4', mark: 4, name: w.pasted, size: w.lines, kind: 'text' },
      ]}
    />
  )
}

function Box({ draft = true }: { draft?: boolean }) {
  const w = useWords()
  const c = useChatWords()
  const [value, setValue] = useState(draft ? w.draft : '')
  return (
    <Composer
      value={value}
      onChange={setValue}
      onSubmit={noop}
      placeholder={c.ask}
      label={c.message}
      marks={HELD}
      header={draft && <Chips removable />}
      leading={
        <Tooltip content={c.attach}>
          <IconButton icon={Plus} aria-label={c.attach} size="sm" />
        </Tooltip>
      }
      trailing={
        <Chip onClick={noop}>
          {c.tierOptimal} <ChevronDown aria-hidden />
        </Chip>
      }
      send={<SendButton label={c.send} disabled={!value.trim()} />}
    />
  )
}

/** The sent message: marks are presses; the pictures and the files under it carry the numbers. */
function Sent() {
  const w = useWords()
  return (
    <UserMessage
      text={w.draft}
      marks={HELD}
      onMark={noop}
      actions={<UserActions />}
      attachments={
        <>
          <PictureTiles
            align="end"
            label={w.pictures}
            openLabel={w.openPicture}
            items={[
              { id: '1', mark: 1, name: 'IMG_2041.png', src: PORTRAIT, onOpen: noop },
              { id: '2', mark: 2, name: 'IMG_2042.png', src: LANDSCAPE, onOpen: noop },
            ]}
          />
          <AttachmentChips
            label={w.attachments}
            removeLabel=""
            openLabel={w.open}
            onOpen={noop}
            items={[
              { id: '3', mark: 3, name: 'checkout-v4.pdf', kind: 'file' },
              { id: '4', mark: 4, name: w.pasted, size: w.lines, kind: 'text' },
            ]}
          />
        </>
      }
    />
  )
}

/** The box with a draft: marks tinted where they stand, the chips numbered the same. */
export const Draft: Story = {
  render: () => (
    <ShellDemo>
      <ChatDemo dock={<Box />}>
        <span />
      </ChatDemo>
    </ShellDemo>
  ),
}

/** The sent message in the chat, the agent's answer naming the pictures by their numbers. */
export const Sent_: Story = {
  name: 'Sent',
  render: () => {
    return (
      <ShellDemo>
        <ChatDemo dock={<Box draft={false} />}>
          <Turn>
            <Sent />
            <SummaryDone />
            <Reply>
              <AnswerText />
            </Reply>
          </Turn>
        </ChatDemo>
      </ShellDemo>
    )
  },
}

function SummaryDone() {
  const t = useTranscriptWords()
  return <Summary state="done" label={t.thought} />
}

function AnswerText() {
  return <Answer source={useWords().answer} />
}
