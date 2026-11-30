import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  PlansSheet,
  SendChoiceSheet,
  SidebarDrawer,
  StartScreen,
  SubscriptionSheet,
  TargetSheet,
  type AttentionItem,
  type Install,
  type StartRecent,
} from '../../src/native/index.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Стартовый экран (#994): приложение открывается на поле ввода. Без аккаунта — подключить свой
 * компьютер или открыть подключённый; «кому» — чип в поле ввода; листы и меню.
 */
const meta = {
  title: 'Mobile/Start',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const mac: Install = {
  id: 'mac',
  kind: 'machine',
  name: 'Alekseis-Mac-mini.local',
  status: { kind: 'online' },
  attention: 1,
}
const waiting: AttentionItem[] = [
  {
    id: 'a1',
    installId: 'mac',
    installName: 'Alekseis-Mac-mini.local',
    kind: 'bcQuestion',
    title: 'npm run build — разрешить?',
    subtitle: 'site',
    when: '3 мин назад',
  },
]
const BUFF = { id: 'buff', name: 'Buff' }
const plans = [
  { code: 'base', name: 'Базовый', price: 990, size: 1 },
  { code: 'plus', name: 'Средний', price: 2990, size: 3 },
  { code: 'max', name: 'Старший', price: 9900, size: 10 },
]
const recents: StartRecent[] = [
  {
    id: 's1',
    title: 'Сравнить тарифы мобильной связи',
    when: '10:12',
    place: 'Buff',
    installId: 'cloud',
    projectId: 'home',
    running: true,
  },
  {
    id: 's2',
    title: 'Письмо арендодателю про ремонт',
    when: 'вчера',
    place: 'Buff',
    installId: 'cloud',
    projectId: 'home',
  },
  {
    id: 's3',
    title: 'Скрипт: переименовать фото по дате',
    when: 'пн',
    place: 'Mac mini',
    installId: 'mac',
    projectId: 'site',
  },
]
const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

const guest = (installs: Install[], value = '') => (
  <StartScreen guest installs={installs} value={value} target={BUFF} onSignIn={() => {}} />
)
const buffChoices = [
  { id: 'model', label: 'Оптимальная', icon: 'brain' as const },
  { id: 'variant', label: 'Обычное мышление' },
  { id: 'work', label: 'Работа' },
]
const macChoices = [
  { id: 'project', label: 'site', icon: 'folderGit' as const },
  { id: 'model', label: 'Claude Sonnet 4.5' },
  { id: 'variant', label: 'Глубокое мышление' },
  { id: 'work', label: 'Работа' },
  { id: 'mode', label: 'Спрашивать' },
]
const user = (extra: Partial<Parameters<typeof StartScreen>[0]> = {}) => (
  <StartScreen
    guest={false}
    choices={buffChoices}
    usage={{ percent: 42, warn: false }}
    installs={[mac]}
    value=""
    target={BUFF}
    onNewChat={() => {}}
    {...extra}
  />
)

export const GuestNothingConnected: Story = { render: () => guest([]) }
export const GuestSendAsks: Story = {
  render: () => (
    <>
      {guest([], 'Сравни три тарифа мобильной связи по моим расходам')}
      <SendChoiceSheet />
    </>
  ),
}
export const GuestWithComputer: Story = { render: () => guest([mac]) }
export const GuestWithComputerSendAsks: Story = {
  render: () => (
    <>
      {guest([mac], 'Сравни три тарифа мобильной связи по моим расходам')}
      <SendChoiceSheet computer={{ name: 'Alekseis-Mac-mini' }} />
    </>
  ),
}
export const GuestPicksTarget: Story = {
  render: () => (
    <>
      {guest([mac])}
      <TargetSheet selected="buff" signedIn={false} computers={[mac]} />
    </>
  ),
}
export const GuestDrawer: Story = {
  render: () => (
    <>
      {guest([mac])}
      <SidebarDrawer
        installs={[mac]}
        content={{ kind: 'start', signedIn: false, recents: [] }}
        {...footer}
      />
    </>
  ),
}
export const SignedIn: Story = { render: () => user({ attention: waiting }) }
export const SignedInComputerTarget: Story = {
  render: () => user({ target: { id: 'mac', name: 'Alekseis-Mac-mini' }, choices: macChoices }),
}
export const SignedInDrawer: Story = {
  render: () => (
    <>
      {user()}
      <SidebarDrawer
        installs={[mac]}
        content={{ kind: 'start', signedIn: true, recents }}
        onNewChat={() => {}}
        onSearch={() => {}}
        {...footer}
      />
    </>
  ),
}
/** #1008: Buff's projects in the drawer, as on the web — the chats under them are outside projects. */
export const SignedInDrawerProjects: Story = {
  render: () => (
    <>
      {user()}
      <SidebarDrawer
        installs={[mac]}
        content={{
          kind: 'start',
          signedIn: true,
          recents,
          projects: [
            {
              id: 'shop',
              name: 'Интернет-магазин',
              description: 'Запустить продажи к весне: каталог на 40 товаров',
              color: 'blue',
            },
            { id: 'trip', name: 'Поездка в Казань', color: 'orange' },
          ],
        }}
        onNewChat={() => {}}
        onSearch={() => {}}
        onOpenProject={() => {}}
        onNewProject={() => {}}
        {...footer}
      />
    </>
  ),
}
/** Buff still starting: «Проекты» are there at once and say so. */
export const SignedInDrawerStarting: Story = {
  render: () => (
    <>
      {user()}
      <SidebarDrawer
        installs={[mac]}
        content={{
          kind: 'start',
          signedIn: true,
          recents: [],
          projects: [],
          projectsStarting: true,
        }}
        onNewChat={() => {}}
        onNewProject={() => {}}
        {...footer}
      />
    </>
  ),
}
export const Limit: Story = {
  render: () =>
    user({
      usage: { percent: 100, warn: true },
      blocked: { when: 'в 18:30', window: '5h', computer: 'Alekseis-Mac-mini' },
      value: '',
    }),
}
export const Plans: Story = {
  render: () => (
    <>
      {user()}
      <PlansSheet plans={plans} onSite={() => {}} />
    </>
  ),
}
/** Сборка из App Store / Google Play: без цен и без «где оформить». */
export const StoreSubscription: Story = {
  render: () => (
    <>
      {user()}
      <SubscriptionSheet computer={{ name: 'Alekseis-Mac-mini' }} />
    </>
  ),
}
export const GuestNothingConnectedEnglish: Story = {
  globals: { locale: 'en' },
  render: () => guest([]),
}
export const PlansEnglish: Story = {
  globals: { locale: 'en' },
  render: () => (
    <>
      {user()}
      <PlansSheet plans={plans} current="plus" />
    </>
  ),
}
