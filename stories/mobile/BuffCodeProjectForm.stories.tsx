import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  InstructionsSheet,
  ProjectActionsSheet,
  ProjectFormSheet,
  ProjectsScreen,
  SessionsScreen,
  type BcProject,
} from '../../src/native/screens/buffcode/index.ts'
import { machine, sessions } from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * A project made and described as the market's leaders do it (#1008): the new-project sheet,
 * «Изменить сведения», the instructions, the project's «…», its page and the list's rows — to be
 * looked at in both languages.
 */
const meta = {
  title: 'Mobile/BuffCode/ProjectForm',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

type Context = { globals: Record<string, unknown> }
const en = (context: Context) => context.globals.locale === 'en'
const online = { kind: 'online' } as const

const shop = (context: Context): BcProject => ({
  id: 'shop',
  name: en(context) ? 'Online shop' : 'Интернет-магазин',
  path: '~/projects/shop',
  sessions: 3,
  lastActive: en(context) ? 'yesterday' : 'вчера',
  color: 'blue',
  description: en(context)
    ? 'Launch sales by spring: a catalogue of 40 goods, delivery across the city, payment on receipt. The site must work on phones first.'
    : 'Запустить продажи к весне: каталог на 40 товаров, доставка по городу, оплата при получении. Сайт должен в первую очередь работать на телефонах.',
})
const instructions = (context: Context) =>
  en(context)
    ? 'Answer briefly. Write texts for buyers in plain words, no jargon.'
    : 'Отвечай коротко. Тексты для покупателей пиши простыми словами, без жаргона.'

export const NewProject: Story = {
  render: () => <ProjectFormSheet creating />,
}

export const NewProjectFilled: Story = {
  render: (_args, context) => (
    <ProjectFormSheet
      creating
      initial={{
        name: shop(context).name,
        description: shop(context).description ?? '',
        instructions: instructions(context),
        color: 'green',
      }}
    />
  ),
}

/** The machine is still starting: the form is filled, «Создать» waits for it. */
export const NewProjectWaiting: Story = {
  render: (_args, context) => (
    <ProjectFormSheet creating waiting initial={{ name: shop(context).name }} />
  ),
}

export const EditDetails: Story = {
  render: (_args, context) => (
    <ProjectFormSheet
      initial={{
        name: shop(context).name,
        description: shop(context).description ?? '',
        color: 'blue',
      }}
    />
  ),
}

export const Instructions: Story = {
  render: (_args, context) => (
    <InstructionsSheet
      title={en(context) ? 'Instructions' : 'Инструкции'}
      text=""
      placeholder={
        en(context)
          ? `Say how to behave and answer in the project “${shop(context).name}”`
          : `Укажите, как вести себя и отвечать в проекте «${shop(context).name}»`
      }
      label={en(context) ? 'Instructions' : 'Инструкции'}
    />
  ),
}

export const ProjectMenu: Story = {
  render: (_args, context) => (
    <ProjectActionsSheet
      name={shop(context).name}
      onDetails={() => undefined}
      onInstructions={() => undefined}
      onMemory={() => undefined}
      onDelete={() => undefined}
    />
  ),
}

/** A project's page: what it is about under the title, its instructions, then its chats. */
export const ProjectPage: Story = {
  render: (_args, context) => (
    <SessionsScreen
      install={machine}
      status={online}
      project={shop(context)}
      sessions={sessions}
      instructions={instructions(context)}
      onDetails={() => undefined}
      onInstructions={() => undefined}
    />
  ),
}

/** A new project: no description, no instructions, no chat yet — each says how to add one. */
export const ProjectPageNew: Story = {
  render: (_args, context) => (
    <SessionsScreen
      install={machine}
      status={online}
      project={{ ...shop(context), description: undefined, sessions: 0 }}
      sessions={[]}
      instructions=""
      onDetails={() => undefined}
      onInstructions={() => undefined}
    />
  ),
}

/** The list: a row says what its project is about; a colour picked shows on its folder. */
export const ProjectsList: Story = {
  render: (_args, context) => (
    <ProjectsScreen
      install={machine}
      status={online}
      projects={[
        shop(context),
        {
          id: 'trip',
          name: en(context) ? 'Trip to Kazan' : 'Поездка в Казань',
          path: '~/projects/trip',
          sessions: 1,
          lastActive: en(context) ? '3 days ago' : '3 дня назад',
          color: 'orange',
          description: en(context)
            ? 'Tickets, a hotel near the centre, a plan for two days'
            : 'Билеты, гостиница у центра, план на два дня',
        },
        { id: 'notes', name: en(context) ? 'Notes' : 'Заметки', path: '~/notes', sessions: 0 },
      ]}
      onNewProject={() => undefined}
      onProjectMore={() => undefined}
    />
  ),
}

/** A cloud machine still starting: the list says so, «Новый проект» can be begun already. */
export const ProjectsStarting: Story = {
  render: () => (
    <ProjectsScreen
      install={{ ...machine, name: 'Buff', cloud: true, status: { kind: 'connecting' } }}
      status={{ kind: 'connecting' }}
      projects={[]}
      onNewProject={() => undefined}
    />
  ),
}

/** Buff's project from the start drawer (#1008): its page with its «…» in the top bar. */
export const CloudProjectPage: Story = {
  render: (_args, context) => (
    <SessionsScreen
      install={{ ...machine, name: 'Buff', cloud: true }}
      status={online}
      project={shop(context)}
      sessions={sessions.slice(0, 2)}
      instructions={instructions(context)}
      onDetails={() => undefined}
      onInstructions={() => undefined}
      onProjectMore={() => undefined}
      onProjectMemory={() => undefined}
      onProjectFiles={() => undefined}
    />
  ),
}
