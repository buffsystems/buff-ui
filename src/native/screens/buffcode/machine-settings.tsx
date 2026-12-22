/** @jsxRuntime automatic */
// «Настройки» of the one menu on the phone (#1066): the paired computer's own pages — its memory,
// connections, plugins, import and self-setup, which the drawer used to list one by one — and
// the way to the app's settings under them.
import '../../strings/claude.ts'
import '../../strings/connections.ts'
import '../../strings/import.ts'
import '../../strings/memory.ts'
import '../../strings/plugins.ts'
import '../../strings/results.ts'
import '../../strings/settings.ts'
import { View } from 'react-native'
import type { IconName } from '../../icons.ts'
import type { Install, InstallStatus } from '../../model.ts'
import { Row, RowGroup } from '../../Row.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { Eyebrow, Gutter, MachineShell } from './shell.tsx'

export type MachinePage = 'memory' | 'connections' | 'plugins' | 'import' | 'setup' | 'claude'

const PAGES: Record<MachinePage, { icon: IconName; key: string }> = {
  memory: { icon: 'star', key: 'memory.title' },
  connections: { icon: 'link', key: 'conn.title' },
  plugins: { icon: 'sparkles', key: 'plugins.title' },
  import: { icon: 'upload', key: 'import.title' },
  setup: { icon: 'plug', key: 'buffcode.setupGroup' },
  // Shown only while Claude Code is installed on the computer: the host lists the page then.
  claude: { icon: 'terminal', key: 'claude.title' },
}

export function MachineSettingsScreen({
  install,
  status,
  pages,
  onOpen,
  onApp,
  onSuggest,
  onMenu,
}: {
  install: Install
  status: InstallStatus
  /** The machine's pages, in the order shown. */
  pages: MachinePage[]
  onOpen?: (page: MachinePage) => void
  /** The app's own settings. */
  onApp?: () => void
  /** A letter with feedback or a suggestion (#1214): here too, a level above the app's settings. */
  onSuggest?: () => void
  onMenu?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <MachineShell install={install} status={status} title={t('sidebar.settings')} onMenu={onMenu}>
      <View style={{ paddingTop: theme.space(3) }}>
        <Gutter gap={theme.space(3)}>
          <Eyebrow>{t(install.cloud ? 'machine.cloud' : 'machine.computer')}</Eyebrow>
          <RowGroup>
            {pages.map((page) => (
              <Row
                key={page}
                icon={PAGES[page].icon}
                title={t(PAGES[page].key)}
                chevron
                onPress={() => onOpen?.(page)}
              />
            ))}
          </RowGroup>
          <Eyebrow>{t('machine.app')}</Eyebrow>
          <RowGroup>
            <Row
              icon="settings"
              title={t('machine.appRow')}
              subtitle={t('machine.appHint')}
              chevron
              onPress={onApp}
            />
            {onSuggest ? (
              <Row
                icon="messageSquare"
                title={t('settings.suggest')}
                subtitle={t('settings.suggestHint')}
                onPress={onSuggest}
              />
            ) : null}
          </RowGroup>
        </Gutter>
      </View>
    </MachineShell>
  )
}
