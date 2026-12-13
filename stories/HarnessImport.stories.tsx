import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  ChatImport,
  HarnessImportSection,
  HarnessOffer,
  HarnessProgress,
  HarnessResult,
  Turn,
} from '../src/react/index.ts'
import { appFrame } from './chat/frame.tsx'
import { ShellDemo } from './chat/ShellDemo.tsx'
import {
  Answer,
  Ask,
  ChatDemo,
  DemoComposer,
  Reply,
  useTranscriptWords,
} from './chat/TranscriptDemo.tsx'
import { machineOffer, machineResult, partialPick, projectOffer } from './harness-fixtures.ts'

/** Bringing a Claude Code and Codex setup over to Buff Code (#1138): the window's side. */
const meta = {
  title: 'Settings/HarnessImport',
  parameters: { layout: 'padded' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const locale = (context: { globals: Record<string, unknown> }) =>
  context.globals.locale === 'en' ? 'en' : 'ru'
const noop = () => undefined

/** The machine's first start: everything found, folded. */
export const MachineOffer: Story = {
  render: (_args, context) => (
    <HarnessOffer
      locale={locale(context)}
      open
      offer={machineOffer(locale(context))}
      onMove={noop}
      onDecline={noop}
    />
  ),
}

/** The same offer with two groups unfolded: one server already here, one unreadable command. */
export const MachineOfferExpanded: Story = {
  render: (_args, context) => (
    <HarnessOffer
      locale={locale(context)}
      open
      offer={machineOffer(locale(context))}
      expanded={['mcp', 'commands']}
      onMove={noop}
      onDecline={noop}
    />
  ),
}

/** Picked item by item: an MCP server left out, a project's chats left out, two chats of another. */
export const MachineOfferPartial: Story = {
  render: (_args, context) => {
    const offer = machineOffer(locale(context))
    return (
      <HarnessOffer
        locale={locale(context)}
        open
        offer={offer}
        picked={partialPick(offer)}
        expanded={['mcp', 'chats', 'chats/claude:notifications']}
        onMove={noop}
        onDecline={noop}
      />
    )
  },
}

/** A project's first opening: into the repository, the project's memory, personal settings. */
export const ProjectOffer: Story = {
  render: (_args, context) => (
    <HarnessOffer
      locale={locale(context)}
      open
      offer={projectOffer(locale(context))}
      expanded={['mcp', 'memory', 'personalMcp']}
      onMove={noop}
      onDecline={noop}
    />
  ),
}

function Working({ lang }: { lang: 'ru' | 'en' }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo
        dock={
          <>
            <HarnessProgress locale={lang} done={120} total={412} />
            <DemoComposer />
          </>
        }
      >
        <Turn>
          <Ask />
          <Reply>
            <Answer source={t.answer} />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

/** Chats coming over in the background: one line above the composer, the work goes on. */
export const Progress: Story = {
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
  render: (_args, context) => <Working lang={locale(context)} />,
}

/** What came of it, group by group. */
export const Result: Story = {
  render: (_args, context) => (
    <HarnessResult
      locale={locale(context)}
      open
      scope="machine"
      groups={machineResult(locale(context))}
      onClose={noop}
    />
  ),
}

/** Settings → Import: the section that runs the offer again, above the chat import. */
export const SettingsSection: Story = {
  render: (_args, context) => (
    <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <HarnessImportSection locale={locale(context)} onFind={noop} />
      <ChatImport locale={locale(context)} imports={[]} when={() => ''} onChoose={noop} />
    </div>
  ),
}
