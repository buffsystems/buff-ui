import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  HarnessOfferSheet,
  HarnessProgress,
  HarnessResultSheet,
  ProjectsScreen,
} from '../../src/native/index.ts'
import { machineOffer, machineResult, partialPick, projectOffer } from '../harness-fixtures.ts'
import { machine, projects } from './fixtures-buffcode.ts'
import { withDevice, withPhone } from './PhoneFrame.tsx'

/**
 * Bringing the paired machine's Claude Code and Codex setup over to Buff Code (#1138): the same
 * offer as in the window and the console — the machine's and a project's — the chats coming over
 * in the background and the result; a tablet shows the sheet centred.
 */
const meta = {
  title: 'Mobile/BuffCode/HarnessImport',
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const locale = (context: { globals: Record<string, unknown> }) =>
  context.globals.locale === 'en' ? 'en' : 'ru'
const online = { kind: 'online' } as const
const noop = () => undefined

const offer = (lang: 'ru' | 'en', expanded: ('mcp' | 'commands')[] = []) => (
  <HarnessOfferSheet
    machine={machine.name}
    offer={machineOffer(lang)}
    expanded={expanded}
    onMove={noop}
    onDecline={noop}
  />
)

export const MachineOffer: Story = {
  decorators: [withPhone],
  render: (_args, context) => offer(locale(context)),
}

/** One server already here, one command that did not read. */
export const MachineOfferExpanded: Story = {
  decorators: [withPhone],
  render: (_args, context) => offer(locale(context), ['mcp', 'commands']),
}

/** Picked item by item: an MCP server left out, a project's chats left out, two chats of another. */
export const MachineOfferPartial: Story = {
  decorators: [withPhone],
  render: (_args, context) => {
    const offer = machineOffer(locale(context))
    return (
      <HarnessOfferSheet
        machine={machine.name}
        offer={offer}
        picked={partialPick(offer)}
        expanded={['chats', 'chats/claude:notifications']}
        onMove={noop}
        onDecline={noop}
      />
    )
  },
  play: ({ canvasElement }) => {
    // The sheet opens at its top; scroll it to the project whose chats are picked in part.
    const title = [...canvasElement.ownerDocument.querySelectorAll('div')].find(
      (el) => el.textContent === 'ml-experiments',
    )
    let box = title?.parentElement
    while (box && !['auto', 'scroll'].includes(getComputedStyle(box).overflowY))
      box = box.parentElement
    if (title && box)
      box.scrollTop += title.getBoundingClientRect().top - box.getBoundingClientRect().top - 12
  },
}

export const ProjectOffer: Story = {
  decorators: [withPhone],
  render: (_args, context) => (
    <HarnessOfferSheet
      machine={machine.name}
      offer={projectOffer(locale(context))}
      expanded={['memory', 'personalMcp']}
      onMove={noop}
      onDecline={noop}
    />
  ),
}

const CHATS = {
  ru: ['Миграция заказов на новую схему', 'Тесты для платёжного шлюза', 'Почему падает сборка iOS'],
  en: [
    'Moving orders to the new schema',
    'Tests for the payment gateway',
    'Why the iOS build fails',
  ],
}

/** The chats coming over while the person goes on: a card above the machine's chats. */
export const Progress: Story = {
  decorators: [withPhone],
  render: (_args, context) => (
    <ProjectsScreen
      install={machine}
      status={online}
      projects={projects}
      view="recent"
      onView={noop}
      recents={CHATS[locale(context)].map((title, at) => ({
        id: `c${at}`,
        projectId: 'billing',
        project: 'billing-service',
        title,
        origin: 'window' as const,
        when: '',
        group: 'today' as const,
      }))}
      notice={<HarnessProgress done={120} total={412} />}
      onMenu={noop}
    />
  ),
}

export const Result: Story = {
  decorators: [withPhone],
  render: (_args, context) => (
    <HarnessResultSheet scope="machine" groups={machineResult(locale(context))} onClose={noop} />
  ),
}

export const TabletMachineOffer: Story = {
  decorators: [withDevice('tablet')],
  parameters: { layout: 'fullscreen' },
  render: (_args, context) => offer(locale(context), ['mcp']),
}
