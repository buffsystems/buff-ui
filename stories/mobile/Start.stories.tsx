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
// A busy computer and Buff's older chats in one list (#1036): newest first, each place has rows.
const mixed: StartRecent[] = (
  [
    ['Открытка ко Дню матери', 'Buff', '22:43'],
    ['Виджеты и визуалы в чате', 'Mac mini', '22:32'],
    ['Ответ на письмо об ИИ-инициативах', 'Mac mini', '19:47'],
    ['Непрочитанные письма: группировка', 'Mac mini', '17:37'],
    ['Мониторинг релизов', 'Mac mini', '17:04'],
    ['Черновики в рабочей почте', 'Mac mini', '16:44'],
    ['Скрипт резервного копирования', 'Buff', '10:33'],
    ['Как работает импорт чатов ChatGPT', 'Buff', '29 нояб.'],
  ] as const
).map(([title, place, when], i) => ({
  id: `m${i}`,
  title,
  when,
  place,
  installId: place === 'Buff' ? 'cloud' : 'mac',
  projectId: 'home',
}))
const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

const guest = (installs: Install[], value = '') => (
  <StartScreen guest installs={installs} value={value} target={BUFF} onSignIn={() => {}} />
)
// #1074: the chat's choice, shown as every chat's composer shows it.
const tiers = [
  { id: 'quick', name: 'Быстрая', hint: 'Короткие ответы и простые поручения' },
  { id: 'fast', name: 'Сбалансированная', hint: 'Повседневная работа' },
  { id: 'smart', name: 'Продвинутая', hint: 'Сложные задачи, где важна точность' },
]
const buffChoices = {
  choice: {
    project: { name: 'Исследования', onPress() {} },
    model: { id: 'fast', name: 'Сбалансированная' },
    models: tiers,
    variant: 'default',
    variants: ['low', 'high'],
    onPickVariant() {},
    work: 'work' as const,
    works: ['work', 'plan', 'setup'] as ('work' | 'plan' | 'setup')[],
    onWork() {},
  },
}
const macChoice = {
  project: { name: 'RBC/work', onPress() {} },
  model: { id: 'flash', name: 'deepseek-v4.1-flash' },
  models: [
    { id: 'flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
    { id: 'kimi', name: 'kimi-k3', hint: 'litellm' },
  ],
  variant: 'high',
  variants: ['low', 'medium', 'high', 'max'],
  onPickVariant() {},
  context: { tokens: 0, window: 500_000 },
  onPickContext() {},
  agents: [
    { id: 'build', name: 'build' },
    { id: 'reviewer', name: 'reviewer' },
  ],
  agent: 'build',
  onPickAgent() {},
  work: 'work' as const,
  works: ['work', 'plan', 'setup'] as ('work' | 'plan' | 'setup')[],
  onWork() {},
  mode: 'ask' as const,
  onMode() {},
}
const macChoices = { choice: macChoice }
const user = (extra: Partial<Parameters<typeof StartScreen>[0]> = {}) => (
  <StartScreen
    guest={false}
    {...buffChoices}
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
  render: () => user({ target: { id: 'mac', name: 'Alekseis-Mac-mini' }, ...macChoices }),
}
/** Компьютер без проекта: отправка подсвечивает чип проекта (#1074). */
export const SignedInComputerNoProject: Story = {
  render: () =>
    user({
      target: { id: 'mac', name: 'Alekseis-Mac-mini' },
      value: 'Почини сборку сайта',
      choice: { ...macChoice, project: { missing: true, onPress() {} } },
    }),
}
/** Окно модели компьютера со стартового экрана (снимок нажимает чип модели): окно контекста (#1074). */
export const SignedInComputerModelSheet: Story = {
  render: () => user({ target: { id: 'mac', name: 'Alekseis-Mac-mini' }, ...macChoices }),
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
/**
 * #1036: the chats of every place, each place's newest among them, and «Все чаты» — the way to
 * Buff's whole list.
 */
export const SignedInDrawerAllChats: Story = {
  render: () => (
    <>
      {user()}
      <SidebarDrawer
        installs={[mac]}
        content={{
          kind: 'start',
          signedIn: true,
          recents: mixed,
          projects: [{ id: 'research', name: 'Исследования', color: 'orange' }],
        }}
        onNewChat={() => {}}
        onOpenProject={() => {}}
        onNewProject={() => {}}
        onAllSessions={() => {}}
        {...footer}
      />
    </>
  ),
}
/** No internet on the device (#1292): a message to Buff waits and goes by itself. */
export const NoInternet: Story = {
  render: () => user({ noInternet: true, value: 'Найди билеты в Казань' }),
}
/** Buff's projects are on their way. */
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
/** #993: стартовые предложения оператора — случайные несколько, как их выдаёт сервер. */
const offers = [
  {
    id: '1',
    label: 'Найди лишние подписки',
    prompt: 'Найди в моей банковской выписке все регулярные списания и подписки.',
  },
  { id: '2', label: 'Меню на неделю и список покупок', prompt: 'Составь меню на неделю.' },
  { id: '3', label: 'Сделай презентацию по моим файлам', prompt: 'Сделай презентацию к встрече.' },
  { id: '4', label: 'Спланируй поездку', prompt: 'Спланируй поездку под мои даты и бюджет.' },
]
export const GuestWithOffers: Story = {
  render: () => (
    <StartScreen guest installs={[]} value="" target={BUFF} offers={offers} onSignIn={() => {}} />
  ),
}
export const SignedInWithOffers: Story = { render: () => user({ offers }) }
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
