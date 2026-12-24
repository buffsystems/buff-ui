import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  AccountScreen,
  AppSettingsScreen,
  CloudStateScreen,
  CloudUsageScreen,
  CodeScreen,
  DeleteAccountScreen,
  HomeScreen,
  NewSessionScreen,
  ProjectsScreen,
  RegisterScreen,
  SessionScreen,
  SessionsScreen,
  SignInScreen,
  WelcomeScreen,
  type CloudState,
  type CloudUsage,
  type Install,
} from '../../src/native/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { models, projects, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Аккаунт и облачная машина (#964): вход, код из письма, регистрация, раздел аккаунта, состояния
 * машины и её использование. Язык — переключателем Storybook (`globals=locale:en`).
 */
const meta = {
  title: 'Mobile/Account',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const cloud = (status: Install['status'], extra: Partial<Install> = {}): Install => ({
  id: 'cloud',
  kind: 'machine',
  name: 'Buff Cloud',
  cloud: true,
  status,
  attention: 0,
  ...extra,
})
const live = cloud({ kind: 'online' })
// The app names no permission mode for a cloud machine: its rules are its own.
const { mode: _mode, ...session } = base
const reading = cloud({ kind: 'online' }, { reading: true })
const states: CloudState[] = ['waking', 'noSubscription', 'blocked', 'failed', 'silent']

export const SignIn: Story = {
  render: () => (
    <SignInScreen
      login=""
      password=""
      onRegister={() => {}}
      onForgot={() => {}}
      onBack={() => {}}
    />
  ),
}
export const SignInFilled: Story = {
  render: () => <SignInScreen login="ivan.petrov" password="correct horse" onRegister={() => {}} />,
}
export const SignInBusy: Story = {
  render: () => <SignInScreen login="ivan.petrov" password="correct horse" busy />,
}
export const SignInRefused: Story = {
  render: () => (
    <SignInScreen
      login="ivan.petrov"
      password="wrong"
      error="Неверный логин или пароль"
      onRegister={() => {}}
    />
  ),
}
export const SignInEnglish: Story = {
  globals: { locale: 'en' },
  render: () => (
    <SignInScreen
      login="ivan.petrov"
      password="wrong"
      error="Wrong login or password"
      onRegister={() => {}}
    />
  ),
}
/** Первый экран сайта чата: что это за сайт — вместо слов о списке машин и QR. */
export const SignInSite: Story = {
  render: () => <SignInScreen login="" password="" site onRegister={() => {}} />,
}
export const SignInSiteEnglish: Story = { ...SignInSite, globals: { locale: 'en' } }
export const Code: Story = {
  render: () => <CodeScreen email="i***@example.com" sender="noreply@buff.systems" code="" />,
}
export const CodeRefused: Story = {
  render: () => <CodeScreen email="i***@example.com" code="123456" error="Неверный код" />,
}
export const CodeEnglish: Story = {
  globals: { locale: 'en' },
  render: () => <CodeScreen email="i***@example.com" sender="noreply@buff.systems" code="1234" />,
}
/** #994: the phone and the web register by e-mail and password — the login is the service's. */
export const Register: Story = {
  render: () => (
    <RegisterScreen
      email=""
      password=""
      accepted={false}
      abroad={false}
      news={false}
      onTerms={() => {}}
      onPrivacy={() => {}}
      onSignIn={() => {}}
    />
  ),
}
export const RegisterRefused: Story = {
  render: () => (
    <RegisterScreen
      email="ivan@example.com"
      login="ivan"
      password="correct horse"
      accepted
      abroad
      error="логин уже занят"
      onTerms={() => {}}
      onPrivacy={() => {}}
    />
  ),
}
export const RegisterEnglish: Story = {
  globals: { locale: 'en' },
  render: () => (
    <RegisterScreen
      email="ivan@example.com"
      login="ivan"
      password="correct horse"
      accepted
      abroad
      news
      onTerms={() => {}}
      onPrivacy={() => {}}
      onSignIn={() => {}}
    />
  ),
}

/** Настройки: строка аккаунта — без входа и после него. */
export const SettingsSignedOut: Story = {
  render: () => (
    <AppSettingsScreen version="1.2.0" installs={1} account={null} onAccount={() => {}} />
  ),
}
export const SettingsSignedIn: Story = {
  render: () => (
    <AppSettingsScreen version="1.2.0" installs={1} account="ivan.petrov" onAccount={() => {}} />
  ),
}
/** Первый экран: вход в аккаунт рядом с QR и кодом. */
export const WelcomeWithSignIn: Story = {
  render: () => <WelcomeScreen onOpen={() => {}} onTour={() => {}} onSignIn={() => {}} />,
}
export const Account: Story = {
  render: () => <AccountScreen login="ivan.petrov" machine={live} />,
}
export const AccountMachineWaking: Story = {
  render: () => (
    <AccountScreen login="ivan.petrov" machine={cloud({ kind: 'cloud', state: 'waking' })} />
  ),
}
export const AccountEnglish: Story = {
  globals: { locale: 'en' },
  render: () => <AccountScreen login="ivan.petrov" machine={reading} />,
}

/** Список машин: облачная машина во всех состояниях — готова, период чтения и пять неживых. */
export const HomeStates: Story = {
  render: () => (
    <HomeScreen
      installs={[
        { ...live, id: 'live' },
        { ...reading, id: 'reading' },
        ...states.map((state) => cloud({ kind: 'cloud', state }, { id: state })),
      ]}
      attention={[]}
    />
  ),
}
export const HomeStatesEnglish: Story = { ...HomeStates, globals: { locale: 'en' } }

export const MachineWaking: Story = {
  render: () => <CloudStateScreen name="Buff Cloud" state="waking" />,
}
export const MachineNoSubscription: Story = {
  render: () => <CloudStateScreen name="Buff Cloud" state="noSubscription" onUsage={() => {}} />,
}
export const MachineBlocked: Story = {
  render: () => <CloudStateScreen name="Buff Cloud" state="blocked" onUsage={() => {}} />,
}
export const MachineFailed: Story = {
  render: () => (
    <CloudStateScreen name="Buff Cloud" state="failed" onRetry={() => {}} onUsage={() => {}} />
  ),
}
export const MachineSilent: Story = {
  render: () => (
    <CloudStateScreen name="Buff Cloud" state="silent" onRetry={() => {}} onUsage={() => {}} />
  ),
}
export const MachineSilentEnglish: Story = { ...MachineSilent, globals: { locale: 'en' } }

/** У облачной машины нет компьютера, на котором открывают проекты: пустой список — своими словами. */
export const MachineNoProjects: Story = {
  render: () => <ProjectsScreen install={live} status={live.status} projects={[]} />,
}
export const MachineNoProjectsEnglish: Story = {
  ...MachineNoProjects,
  globals: { locale: 'en' },
}
export const MachineNoSessions: Story = {
  render: () => (
    <SessionsScreen install={live} status={live.status} project={projects[0]} sessions={[]} />
  ),
}
/** Сайт чата: сессия из этого браузера и сессия с устройства, которое машина не различает. */
export const MachineSessionsFromBrowser: Story = {
  render: () => (
    <SessionsScreen
      install={live}
      status={live.status}
      project={projects[0]}
      sessions={[
        { ...sessions[0]!, id: 'b1', origin: 'browser', running: false, attention: 0 },
        { ...sessions[1]!, id: 'b2', origin: 'device' },
      ]}
    />
  ),
}
export const MachineSessionsFromBrowserEnglish: Story = {
  ...MachineSessionsFromBrowser,
  globals: { locale: 'en' },
}

/** Облачная машина в работе: нет режима разрешений в новой сессии и у поля ввода, нет терминала. */
export const MachineNewSession: Story = {
  render: () => (
    <NewSessionScreen
      install={live}
      status={live.status}
      choice={{
        project: { name: projects[0]!.name },
        model: { id: models[0]!.id, name: 'Продвинутая' },
        work: 'work',
        works: ['work', 'plan', 'setup'],
        onWork: () => {},
      }}
    />
  ),
}
export const MachineSession: Story = {
  render: () => <SessionScreen {...session} install={live} />,
}
/** Известная машина просыпается: её экраны остаются — только чтение, под плашкой. */
export const MachineWakingBanner: Story = {
  render: () => {
    const waking = cloud({ kind: 'cloud', state: 'waking' })
    return <SessionScreen {...session} install={waking} status={waking.status} running={false} />
  },
}
/** Период чтения: машина открыта, модели отключены — плашка над каждым её экраном. */
export const MachineReading: Story = {
  render: () => <SessionScreen {...session} install={reading} />,
}
export const MachineReadingEnglish: Story = { ...MachineReading, globals: { locale: 'en' } }

const usage: CloudUsage = {
  subscription: { status: 'active', plan: 'Pro', until: '24 декабря 2026 г.' },
  windows: [
    { id: '5h', percent: 42, resets: '18:30', resetsToday: true },
    { id: 'week', percent: 77, resets: '30 ноября в 9:00' },
  ],
}
export const Usage: Story = { render: () => <CloudUsageScreen usage={usage} /> }
export const UsageEnglish: Story = {
  globals: { locale: 'en' },
  render: () => (
    <CloudUsageScreen
      usage={{
        subscription: { status: 'active', plan: 'Pro', until: 'December 24, 2026' },
        windows: [
          { id: '5h', percent: 42, resets: '6:30 PM', resetsToday: true },
          { id: 'week', percent: 100, resets: 'November 30 at 9:00 AM' },
        ],
        diskWarning: 86,
      }}
    />
  ),
}
/** #1014: неизрасходованный остаток недельного лимита перенесён — оба окна больше тарифных. */
export const UsageCarried: Story = {
  render: () => <CloudUsageScreen usage={{ ...usage, carryPct: 40 }} />,
}
export const UsageCarriedEnglish: Story = {
  globals: { locale: 'en' },
  render: () => (
    <CloudUsageScreen
      usage={{
        subscription: { status: 'active', plan: 'Pro', until: 'December 24, 2026' },
        windows: [
          { id: '5h', percent: 42, resets: '6:30 PM', resetsToday: true },
          { id: 'week', percent: 77, resets: 'November 30 at 9:00 AM' },
        ],
        carryPct: 40,
      }}
    />
  ),
}
export const UsageDiskWarning: Story = {
  render: () => <CloudUsageScreen usage={{ ...usage, diskWarning: 86 }} />,
}
export const UsageReading: Story = {
  render: () => (
    <CloudUsageScreen
      usage={{
        subscription: { status: 'grace', plan: 'Pro', until: '12 ноября 2026 г.' },
        windows: [],
      }}
    />
  ),
}
export const UsageNoSubscription: Story = {
  render: () => <CloudUsageScreen usage={{ subscription: { status: 'none' }, windows: [] }} />,
}
export const UsageBlocked: Story = {
  render: () => <CloudUsageScreen usage={{ subscription: { status: 'blocked' }, windows: [] }} />,
}
export const UsageLoading: Story = { render: () => <CloudUsageScreen loading /> }
export const UsageFailed: Story = { render: () => <CloudUsageScreen failed /> }

/** Удаление аккаунта (#764, Apple 5.1.1(v)): что удалится, оплаченные дни, код из письма. */
export const DeleteAccount: Story = {
  render: () => (
    <DeleteAccountScreen until="28 декабря 2026 г." onSendCode={() => {}} onBack={() => {}} />
  ),
}
export const DeleteAccountOwner: Story = {
  render: () => (
    <DeleteAccountScreen
      error="Вы владелец организации «acme» — передайте её другому участнику или удалите в кабинете, затем удалите аккаунт."
      onBack={() => {}}
    />
  ),
}
export const DeleteAccountCode: Story = {
  render: () => (
    <CodeScreen email="i***n@example.com" code="" deleting onResend={() => {}} onBack={() => {}} />
  ),
}
