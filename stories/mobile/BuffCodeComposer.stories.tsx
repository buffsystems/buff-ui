import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ModelSheet,
  SessionScreen,
  type SessionScreenProps,
} from '../../src/native/screens/buffcode/index.ts'
import { AttachSourceSheet } from '../../src/native/screens/cabinet/attachments.tsx'
import { composerView } from '../../src/shared/chat/index.ts'
import { captionChat } from '../chat/caption-chat.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { itemsOf } from './chat-items.ts'
import { commands, machine } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The composer on the phone (#1072): one line at rest, a box over its row in use; the model and
 * its thinking as one chip that opens their sheet; «+» for files and commands; a round arrow
 * back to the chat's end. A press in the box opens it (the shots press it).
 */
const meta = {
  title: 'Mobile/BuffCode/Composer',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const TIERS = [
  { id: 'fast', name: 'Быстрая', hint: 'Короткие ответы и простые поручения' },
  { id: 'balanced', name: 'Сбалансированная', hint: 'Для повседневной работы' },
  { id: 'strong', name: 'Сильная', hint: 'Для сложных задач и кода' },
]

const done = captionChat()
const live = captionChat(28)

/** The cloud chat of the shots: the silent DeepSeek chat, its tier and thinking. */
const cloud: SessionScreenProps = {
  ...base,
  install: { ...machine, name: 'Buff', cloud: true },
  project: { ...base.project, name: 'Исследования' },
  session: { ...base.session, title: 'Поддержка DeepSeek v4.1 flash в maya и strata' },
  items: itemsOf(done),
  running: false,
  model: 'Сбалансированная',
  variant: 'high',
  models: TIERS,
  modelId: 'balanced',
  onModel: () => {},
  variants: ['low', 'high'],
  onPickVariant: () => {},
  onDetails: () => {},
  onAttach: () => {},
}
const { git: _git, ...noGit } = cloud

/** At rest: one line — «+», the box, the send. */
export const AtRest: Story = { render: () => <SessionScreen {...noGit} /> }
/** Something written: the box opens over «+», the model's chip and the send. */
export const Typed: Story = {
  render: () => (
    <SessionScreen {...noGit} prompt="А какая скорость на RTX 4090 при контексте 64K?" />
  ),
}
/** «Сбалансированная» with its default thinking: the chip names the model alone. */
export const BalancedOnly: Story = {
  render: () => (
    <SessionScreen
      {...noGit}
      variant="default"
      prompt="А какая скорость на RTX 4090 при контексте 64K?"
    />
  ),
}
/** «Команды» in «+»: the box gets «/» and the chat's commands open over it, filtered as typed. */
export const Commands: Story = {
  render: () => <SessionScreen {...noGit} commands={commands} prompt="/" slashQuery="/" />,
}
/** At work, the box empty: «Стоп» in the line. */
export const RunningAtRest: Story = {
  render: () => (
    <SessionScreen
      {...noGit}
      items={itemsOf(live)}
      running
      working={{ since: Date.now() - live.now }}
    />
  ),
}
/** At work with something written: «В очередь». */
export const RunningTyped: Story = {
  render: () => (
    <SessionScreen
      {...noGit}
      items={itemsOf(live)}
      running
      working={{ since: Date.now() - live.now }}
      prompt="И проверь заодно Strata 0.2.13 на Mac"
    />
  ),
}
/** Read up the chat: the round arrow back to its end, with the dot of something new. */
export const ToLatest: Story = {
  render: () => <SessionScreen {...noGit} initialScroll="top" />,
}
/**
 * A computer, not the cloud: the work mode and the permission mode as icons beside «+» — a press
 * opens their menu (the shots press them).
 */
export const OnComputer: Story = {
  render: () => (
    <SessionScreen
      {...cloud}
      install={machine}
      mode="edit"
      work="plan"
      works={['work', 'plan', 'setup']}
      onWorkPick={() => {}}
      onModePick={() => {}}
      model="Sonnet 5.5"
      variant="medium"
      prompt="Составь план переезда на новую версию"
    />
  ),
}
/** The model's chip pressed: the models with what each is for, the thinking, the chat. */
export const ModelSheetOpen: Story = {
  render: () => (
    <>
      <SessionScreen {...noGit} />
      <ModelSheet
        sheet={
          composerView(
            {
              model: { id: 'balanced' },
              models: TIERS,
              variant: 'high',
              variants: ['low', 'high'],
              onPickVariant: () => {},
              onDetails: () => {},
            },
            'ru',
          ).sheet
        }
      />
    </>
  ),
}
/** «+» pressed: files, and the chat's commands. */
export const PlusMenu: Story = {
  render: () => (
    <>
      <SessionScreen {...noGit} />
      <AttachSourceSheet onCommands={() => {}} />
    </>
  ),
}
