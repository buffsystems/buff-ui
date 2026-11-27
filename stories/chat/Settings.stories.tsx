import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Brush, Database, Gauge, Info, Keyboard, NotebookPen, Plug, UserRound } from 'lucide-react'
import {
  Segmented,
  SettingsGroup,
  SettingsLayout,
  SettingsRow,
  Switch,
  useLayoutMode,
} from '../../src/react/index.ts'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'

/**
 * Settings over the working shell: a dialog with a section list on a desktop and a tablet (the
 * full height in portrait), a page on a phone (the list, then a section).
 */
const meta = {
  title: 'Chat/Settings',
  component: SettingsLayout,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SettingsLayout>

export default meta
type Story = StoryObj<typeof meta>

function Demo({ start }: { start: string | null }) {
  const w = useChatWords()
  const mode = useLayoutMode()
  const [current, setCurrent] = useState(start)
  const [theme, setTheme] = useState<string>('system')
  const [density, setDensity] = useState<string>('normal')
  const [notify, setNotify] = useState(false)
  const settings = (
    <SettingsLayout
      mode={mode.settings}
      open
      onOpenChange={() => {}}
      title={w.settings}
      current={current ?? (mode.settings === 'page' ? null : 'look')}
      onSelect={setCurrent}
      sections={[
        { id: 'account', label: w.sAccount, icon: UserRound, hint: w.sAccountHint },
        { id: 'look', label: w.sLook, icon: Brush, hint: w.sLookHint },
        { id: 'usage', label: w.sUsage, icon: Gauge, hint: w.sUsageHint },
        { id: 'memory', label: w.sMemory, icon: NotebookPen, hint: w.sMemoryHint },
        { id: 'connections', label: w.sConnections, icon: Plug, hint: w.sConnectionsHint },
        { id: 'data', label: w.sData, icon: Database, hint: w.sDataHint },
        { id: 'keys', label: w.sKeys, icon: Keyboard, hint: w.sKeysHint },
        { id: 'about', label: w.sAbout, icon: Info, hint: w.sAboutHint },
      ]}
    >
      <SettingsGroup title={w.look}>
        <SettingsRow label={w.theme} hint={w.themeHint}>
          <Segmented
            size="sm"
            label={w.theme}
            value={theme}
            onChange={setTheme}
            options={[
              { id: 'light', label: w.light },
              { id: 'dark', label: w.dark },
              { id: 'system', label: w.system },
            ]}
          />
        </SettingsRow>
        <SettingsRow label={w.language} hint={w.languageHint}>
          <Segmented
            size="sm"
            label={w.language}
            value="ru"
            onChange={() => {}}
            options={[
              { id: 'ru', label: 'Русский' },
              { id: 'en', label: 'English' },
            ]}
          />
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup title={w.transcript}>
        <SettingsRow label={w.density} hint={w.densityHint}>
          <Segmented
            size="sm"
            label={w.density}
            value={density}
            onChange={setDensity}
            options={[
              { id: 'normal', label: w.densityNormal },
              { id: 'thinking', label: w.densityThinking },
              { id: 'verbose', label: w.densityVerbose },
            ]}
          />
        </SettingsRow>
        <SettingsRow label={w.notify} hint={w.notifyHint}>
          <Switch checked={notify} onCheckedChange={setNotify} aria-label={w.notify} />
        </SettingsRow>
      </SettingsGroup>
    </SettingsLayout>
  )
  // A phone shows settings as the page itself; elsewhere they open over the shell.
  if (mode.settings === 'page') return settings
  return (
    <>
      <ShellDemo />
      {settings}
    </>
  )
}

const args = {
  mode: 'dialog' as const,
  open: true,
  onOpenChange: () => {},
  title: '',
  sections: [],
  current: null,
  onSelect: () => {},
  children: null,
}

/** A section open. */
export const Section: Story = { args, render: () => <Demo start="look" /> }

/** Just opened: a dialog shows the first section, a phone shows the list. */
export const Opened: Story = { args, render: () => <Demo start={null} /> }
