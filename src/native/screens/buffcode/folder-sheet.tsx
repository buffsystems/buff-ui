/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { EmptyState } from '../../Feedback.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import '../../strings/buffcode.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { ListSkeleton } from '../cabinet/parts.tsx'

/**
 * «Открыть существующую папку» (#999): the folders of the machine's home, one level at a time.
 * The person walks in and up and takes the folder they are in; the app turns it into a project.
 */
export function FolderSheet({
  path,
  folders,
  loading = false,
  busy = false,
  onOpen,
  onUp,
  onChoose,
  onClose,
}: {
  /** Where the sheet is, relative to the home; '' — the home itself. */
  path: string
  folders: string[]
  loading?: boolean
  /** The folder is being made a project. */
  busy?: boolean
  onOpen: (name: string) => void
  onUp: () => void
  onChoose: () => void
  onClose?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const atHome = path === ''
  return (
    <Sheet title={t('buffcode.openFolder')} onClose={onClose}>
      <View style={{ gap: theme.space(3) }}>
        <Text tone="muted">{atHome ? t('buffcode.folderHome') : `~/${path}`}</Text>
        {loading && folders.length === 0 ? (
          <ListSkeleton rows={3} />
        ) : (
          <RowGroup>
            {!atHome && <Row icon="arrowLeft" title={t('buffcode.folderUp')} onPress={onUp} />}
            {folders.map((name) => (
              <Row key={name} icon="folder" title={name} chevron onPress={() => onOpen(name)} />
            ))}
          </RowGroup>
        )}
        {!loading && folders.length === 0 && atHome && (
          <EmptyState icon="folder" title={t('buffcode.foldersNone')} />
        )}
        <Button variant="primary" block loading={busy} disabled={atHome || busy} onPress={onChoose}>
          {atHome
            ? t('buffcode.folderPick')
            : t('buffcode.folderChoose', { name: path.split('/').pop() ?? path })}
        </Button>
      </View>
    </Sheet>
  )
}
