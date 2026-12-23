import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ImproveOfferSheet,
  ImproveOneSheet,
  ImprovePickScreen,
  ImproveSettingsScreen,
  ImproveThanksSheet,
  ProjectsScreen,
  SessionScreen,
  ViewMenu,
} from '../../src/native/index.ts'
import { machine, projects, sessions, timeline } from '../mobile/fixtures-buffcode.ts'
import { withPhone } from '../mobile/PhoneFrame.tsx'
import { improveChats, improveSent } from './fixtures.ts'

/** «Помочь улучшить модель» (#1237) in the phone app, iOS and Android. */
const meta = {
  title: 'Improve/Phone',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>
const noop = () => undefined
const online = { kind: 'online' } as const
const lang = (context: { globals: Record<string, unknown> }) =>
  context.globals.locale === 'en' ? 'en' : 'ru'

const under = <ProjectsScreen install={machine} status={online} projects={projects} />
const chat = (
  <SessionScreen
    install={machine}
    status={online}
    session={sessions[0]!}
    project={projects[0]!}
    items={timeline}
  />
)

export const Offer: Story = {
  render: () => (
    <>
      {under}
      <ImproveOfferSheet onShare={noop} onLater={noop} onDecline={noop} />
    </>
  ),
}
export const PickAll: Story = {
  render: (_args, context) => (
    <ImprovePickScreen chats={improveChats(lang(context))} onMenu={noop} onBack={noop} />
  ),
}
export const Declined: Story = {
  render: () => (
    <>
      {under}
      <ImproveThanksSheet onClose={noop} />
    </>
  ),
}
export const ChatMenu: Story = {
  render: () => (
    <>
      {chat}
      <ViewMenu
        onUsage={noop}
        onDetails={noop}
        onRename={noop}
        onShare={noop}
        onExport={noop}
        onImprove={noop}
      />
    </>
  ),
}
export const OneChat: Story = {
  render: (_args, context) => (
    <>
      {chat}
      <ImproveOneSheet title={improveChats(lang(context))[0]!.title} onClose={noop} />
    </>
  ),
}
export const InSettings: Story = {
  render: (_args, context) => (
    <ImproveSettingsScreen
      ask
      every={50}
      signedIn
      sent={improveSent(lang(context))}
      onMenu={noop}
      onBack={noop}
    />
  ),
}
