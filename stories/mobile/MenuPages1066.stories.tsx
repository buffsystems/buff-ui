import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  MachineSettingsScreen,
  ProjectFilesScreen,
  ResultsScreen,
  type Install,
} from '../../src/native/index.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * The pages the one menu (#1066) leads to on the phone and that it did not have: «Результаты»
 * and «Файлы» of the cloud, and «Настройки» — the machine's own pages (memory, connections,
 * plugins, import, self-setup) with the way to the app's settings.
 */
const meta = {
  title: 'Mobile/Navigation/Menu pages 1066',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const online = { kind: 'online' } as const
const cloud: Install = {
  id: 'cloud',
  kind: 'machine',
  name: 'Облако Buff',
  status: online,
  attention: 0,
  cloud: true,
}
const laptop: Install = { ...cloud, id: 'm', name: 'MacBook Pro', cloud: false }

export const Results: Story = {
  render: () => (
    <ResultsScreen
      install={cloud}
      status={online}
      more
      items={[
        {
          id: 'a',
          name: 'Меню на осень.pdf',
          meta: 'PDF · 312 КБ · 30 нояб.',
          chat: 'Меню на осень',
        },
        {
          id: 'b',
          name: 'План переезда.md',
          meta: 'MD · 4 КБ · 28 нояб.',
          chat: 'Переезд на новый хостинг',
          excerpt: 'Шаг 1. Перенести почту. Шаг 2. Переключить домен. Шаг 3. Проверить формы.',
        },
        {
          id: 'c',
          name: 'logo.png',
          meta: 'PNG · 88 КБ · 21 нояб.',
          chat: 'Логотип',
          icon: 'image',
        },
        {
          id: 'd',
          name: 'черновик.txt',
          meta: 'TXT · 1 КБ · 2 нояб.',
          chat: 'Квартальный отчёт',
          missing: true,
        },
      ]}
    />
  ),
}

export const ResultsEmpty: Story = {
  render: () => <ResultsScreen install={cloud} status={online} items={[]} />,
}

export const Files: Story = {
  render: () => (
    <ProjectFilesScreen
      install={cloud}
      status={online}
      project=""
      folder=""
      title="Файлы"
      onMenu={() => {}}
      entries={[
        { name: 'Сайт кофейни', kind: 'dir' },
        { name: 'Квартальный отчёт', kind: 'dir' },
        { name: 'заметки.md', kind: 'file', meta: '4 КБ · вчера' },
      ]}
    />
  ),
}

export const SettingsCloud: Story = {
  render: () => (
    <MachineSettingsScreen
      install={cloud}
      status={online}
      pages={['memory', 'connections', 'plugins', 'import', 'setup', 'improve']}
    />
  ),
}

export const SettingsComputer: Story = {
  render: () => (
    <MachineSettingsScreen
      install={laptop}
      status={online}
      pages={['memory', 'connections', 'plugins', 'import', 'setup', 'improve']}
      onSuggest={() => undefined}
    />
  ),
}
