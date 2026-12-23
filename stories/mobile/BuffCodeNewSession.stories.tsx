import type { Meta, StoryObj } from '@storybook/react-vite'
import { NewSessionScreen } from '../../src/native/screens/buffcode/index.ts'
import type { ChatChoice, Install } from '../../src/native/index.ts'
import { offline } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Новый чат (#1074): пустой чат, как в вебе и на стартовом экране — приветствие и подсказки,
 * затем единое поле отправки (`ChatComposer`) с выбором чата: над полем только проект; модель с
 * размышлениями, окном контекста и агентом — за чипом модели, режим работы и разрешения — иконки.
 * Снимки нажимают «Отправить», чип модели и строки его окна.
 */
const meta = {
  title: 'Mobile/BuffCode/NewSession',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const status = { kind: 'online' } as const
const mac: Install = {
  id: 'mac',
  kind: 'machine',
  name: 'Alekseis-Mac-mini.local',
  status,
  attention: 0,
}
const cloud: Install = {
  id: 'cloud',
  kind: 'machine',
  name: 'Buff',
  cloud: true,
  status,
  attention: 0,
}
const nothing = () => undefined
const computer: ChatChoice = {
  project: { onPress: nothing },
  model: { id: 'litellm/deepseek-v4.1-flash', name: 'deepseek-v4.1-flash' },
  models: [
    { id: 'litellm/deepseek-v4.1-flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
    { id: 'litellm/kimi-k3', name: 'kimi-k3', hint: 'litellm' },
    { id: 'anthropic/claude-sonnet-5-5', name: 'Claude Sonnet 5.5', hint: 'Anthropic' },
  ],
  onPickModel: nothing,
  variant: 'default',
  variants: ['low', 'medium', 'high', 'max'],
  onPickVariant: nothing,
  context: { tokens: 0, window: 500_000 },
  onPickContext: nothing,
  agents: [
    { id: 'build', name: 'build' },
    { id: 'reviewer', name: 'reviewer' },
  ],
  agent: 'build',
  onPickAgent: nothing,
  mode: 'ask',
  onMode: nothing,
  work: 'work',
  works: ['work', 'plan', 'setup'],
  onWork: nothing,
}
const withProject: ChatChoice = { ...computer, project: { name: 'RBC/work', onPress: nothing } }
const onCloud: ChatChoice = {
  project: { name: 'Исследования', onPress: nothing },
  model: { id: 'buff/fast', name: 'Сбалансированная' },
  models: [
    { id: 'buff/quick', name: 'Быстрая', hint: 'Короткие ответы и простые поручения' },
    { id: 'buff/fast', name: 'Сбалансированная', hint: 'Повседневная работа' },
    { id: 'buff/smart', name: 'Продвинутая', hint: 'Сложные задачи, где важна точность' },
  ],
  onPickModel: nothing,
  variant: 'default',
  variants: ['low', 'high'],
  onPickVariant: nothing,
  work: 'work',
  works: ['work', 'plan', 'setup'],
  onWork: nothing,
}
const page = {
  onMenu: nothing,
  onBack: nothing,
  onPrompt: nothing,
  onAttach: nothing,
  onStart: nothing,
}

/** Спаренный с Buff Code: проект выбран, модель — последняя в нём. */
export const Computer: Story = {
  render: () => <NewSessionScreen {...page} install={mac} status={status} choice={withProject} />,
}
/** Проект ещё не выбран: модель уже выбрана автоматически и меняется. */
export const ComputerNoProject: Story = {
  render: () => <NewSessionScreen {...page} install={mac} status={status} choice={computer} />,
}
/** Написано без проекта — снимок нажимает «Отправить»: чип проекта подсвечен ошибкой. */
export const ComputerNoProjectSent: Story = {
  render: () => (
    <NewSessionScreen
      {...page}
      install={mac}
      status={status}
      choice={computer}
      prompt="Почини сборку сайта"
    />
  ),
}
export const ComputerEnglish: Story = { ...Computer, globals: { locale: 'en' } }
/** Спаренный с code.buff.systems: из проекта — проект уже стоит. */
export const Cloud: Story = {
  render: () => <NewSessionScreen {...page} install={cloud} status={status} choice={onCloud} />,
}
/** Новая самонастройка (#891): проекта не выбирают — агент работает в последнем. */
export const Setup: Story = {
  render: () => (
    <NewSessionScreen
      {...page}
      install={mac}
      status={status}
      choice={{ ...withProject, work: 'setup' }}
    />
  ),
}
export const SetupNoProject: Story = {
  render: () => (
    <NewSessionScreen
      {...page}
      install={mac}
      status={status}
      choice={{ ...computer, project: {}, work: 'setup' }}
    />
  ),
}
export const Offline: Story = {
  render: () => (
    <NewSessionScreen
      {...page}
      install={{ ...mac, status: offline }}
      status={offline}
      choice={withProject}
    />
  ),
}
/** Файлы для первого сообщения (#943) — в поле, как в чате. */
export const WithFiles: Story = {
  render: () => (
    <NewSessionScreen
      {...page}
      install={mac}
      status={status}
      choice={withProject}
      prompt="Сверь отчёт с выгрузкой"
      staged={[
        { id: 'f1', name: 'отчёт-ноябрь.pdf', size: 482_000, kind: 'file' },
        { id: 'f2', name: 'выгрузка.csv', size: 91_000, kind: 'file' },
      ]}
      onRemoveStaged={nothing}
    />
  ),
}
