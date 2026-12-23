/** @jsxRuntime automatic */
// #1243: this phone's notifications of one chat, a project or a computer turned off — for an hour,
// till the morning, or until turned on. The wider one decides: with the computer's off, its
// projects and chats are silent, and their menus say where it was turned off.
import '../../strings/notifications.ts'
import { Icon } from '../../Icon.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

export type MuteScope = 'chat' | 'project' | 'machine'
export type MuteTerm = 'hour' | 'morning' | 'always'

/** What silences the thing: itself or something wider, by `name`; `until` — «завтра, 8:00». */
export interface MuteView {
  scope: MuteScope
  name: string
  until?: string
}

const FOR_KEY = {
  chat: 'notif.offForOther',
  project: 'notif.offForProject',
  machine: 'notif.offForOther',
}

/** «Включены», «Выключены до 15:40», «Выключены для проекта «Shop» до завтра, 8:00». */
export function muteLine(t: ReturnType<typeof useT>, target: MuteScope, mute: MuteView | null) {
  if (!mute) return t('notif.on')
  const off = mute.scope === target ? t('notif.off') : t(FOR_KEY[mute.scope], { name: mute.name })
  return mute.until ? t('notif.offUntil', { off, until: mute.until }) : off
}

/** «Уведомления» of a menu or a page: how they are now, and the way to change it. */
export function NoticesRow({
  target,
  mute,
  disabled,
  onPress,
}: {
  target: MuteScope
  mute: MuteView | null
  disabled?: boolean
  onPress?: () => void
}) {
  const t = useT()
  return (
    <Row
      icon={mute ? 'bellOff' : 'bell'}
      title={t('notif.title')}
      subtitle={muteLine(t, target, mute)}
      lines={2}
      onPress={onPress}
      {...(disabled ? { disabled } : {})}
    />
  )
}

/** The mark of a row whose notifications are off. */
export function MutedMark({ muted }: { muted?: boolean | undefined }) {
  const theme = useTheme()
  return muted ? <Icon name="bellOff" size={16} color={theme.colors.mutedForeground} /> : null
}

export function MuteSheet({
  target,
  name,
  mute,
  morning,
  onMute,
  onUnmute,
  onClose,
}: {
  target: MuteScope
  /** The chat, the project or the computer it is about. */
  name: string
  mute: MuteView | null
  /** The next morning in words: «завтра, 8:00». */
  morning: string
  onMute?: (term: MuteTerm) => void
  onUnmute?: () => void
  onClose?: () => void
}) {
  const t = useT()
  const wider = mute && mute.scope !== target
  return (
    <Sheet title={t('notif.title')} onClose={onClose}>
      <Text tone="fg2">
        {name} · {muteLine(t, target, mute)}
      </Text>
      {wider ? (
        <Text tone="muted">
          {t(mute.scope === 'project' ? 'notif.onInProject' : 'notif.onInMachine')}
        </Text>
      ) : (
        <>
          {mute && (
            <RowGroup>
              <Row icon="bell" title={t('notif.turnOn')} onPress={onUnmute} />
            </RowGroup>
          )}
          <Text variant="caption" tone="muted">
            {t(mute ? 'notif.changeTerm' : 'notif.turnOff')}
          </Text>
          <RowGroup>
            <Row icon="clock" title={t('notif.forHour')} onPress={() => onMute?.('hour')} />
            <Row
              icon="clock"
              title={t('notif.tillMorning', { morning })}
              onPress={() => onMute?.('morning')}
            />
            <Row icon="bellOff" title={t('notif.always')} onPress={() => onMute?.('always')} />
          </RowGroup>
          <Text variant="caption" tone="muted">
            {t('notif.muteHint')}
          </Text>
        </>
      )}
    </Sheet>
  )
}
