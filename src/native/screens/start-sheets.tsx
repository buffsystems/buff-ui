/** @jsxRuntime automatic */
// The start screen's sheets (#994): where a guest's message goes, who the composer sends to,
// and Buff's plans with their prices — no way to pay from the app, the site is named instead.
import '../strings/start.ts'
import { View } from 'react-native'
import { Button } from '../Button.tsx'
import { Icon } from '../Icon.tsx'
import type { Install } from '../model.ts'
import { Row, RowGroup } from '../Row.tsx'
import { Sheet } from '../Sheet.tsx'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'
import { installIcon } from './home.tsx'
import { statusLabel } from './status.tsx'

function Or() {
  const t = useT()
  const theme = useTheme()
  const line = { flex: 1, height: 1, backgroundColor: theme.colors.border }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(3) }}>
      <View style={line} />
      <Text variant="caption" tone="muted">
        {t('start.or')}
      </Text>
      <View style={line} />
    </View>
  )
}

/**
 * A guest sent to Buff: an account first — the text waits for it. Or the message goes to a
 * connected computer with no account, or a computer gets connected.
 */
export function SendChoiceSheet({
  computer,
  onRegister,
  onSignIn,
  onSendToComputer,
  onConnect,
  onClose,
}: {
  /** The computer the message can go to instead; absent — none is connected. */
  computer?: { name: string }
  onRegister?: () => void
  onSignIn?: () => void
  onSendToComputer?: () => void
  onConnect?: () => void
  onClose?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <Sheet title={t('start.sendTitle')} onClose={onClose}>
      <View style={{ gap: theme.space(3), paddingBottom: theme.space(2) }}>
        <Text tone="muted">{t('start.sendText')}</Text>
        <Button variant="primary" size="lg" block onPress={onRegister}>
          {t('start.register')}
        </Button>
        <Button variant="outline" size="lg" block onPress={onSignIn}>
          {t('start.signIn')}
        </Button>
        <Or />
        {/* The own computer at the account's weight (review B3): no account is needed for it. */}
        {computer ? (
          <View style={{ gap: 4 }}>
            <Button variant="outline" size="lg" leadingIcon="cpu" block onPress={onSendToComputer}>
              {t('start.writeTo', { name: computer.name })}
            </Button>
            <Text variant="caption" tone="muted" align="center">
              {t('start.noAccountNeeded')}
            </Text>
          </View>
        ) : (
          <Button variant="outline" size="lg" leadingIcon="qrCode" block onPress={onConnect}>
            {t('start.connectTitle')}
          </Button>
        )}
      </View>
    </Sheet>
  )
}

/** Who the composer sends to: Buff, or one of the connected computers. */
export function TargetSheet({
  selected,
  signedIn,
  buff = true,
  plan,
  computers,
  onSelect,
  onConnect,
  onClose,
}: {
  /** `buff` or an install's id. */
  selected: string
  signedIn: boolean
  /** Buff is offered: a build with accounts (review B4). */
  buff?: boolean
  /** The plan and its use, for Buff's line («Средний · 42%»); absent — not known. */
  plan?: string
  /** Only installs a chat can go to: Buff Code computers. */
  computers: Install[]
  onSelect?: (id: string) => void
  onConnect?: () => void
  onClose?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const mark = (id: string) =>
    id === selected ? <Icon name="check" size={18} color={theme.colors.primary} /> : undefined
  const buffLine = [t('start.targetBuff'), signedIn ? plan : t('start.targetBuffNoAccount')].filter(
    Boolean,
  )
  return (
    <Sheet title={t('start.targetTitle')} onClose={onClose}>
      <View style={{ gap: theme.space(3), paddingBottom: theme.space(2) }}>
        <RowGroup>
          {buff && (
            <Row
              icon="brain"
              title={t('start.buff')}
              subtitle={buffLine.join(' · ')}
              trailing={mark('buff')}
              onPress={() => onSelect?.('buff')}
            />
          )}
          {computers.map((c) => (
            <Row
              key={c.id}
              icon={installIcon(c)}
              title={c.name}
              // «Без аккаунта» says something to a guest only (review m4).
              subtitle={[
                signedIn ? t('start.targetComputerShort') : t('start.targetComputer'),
                statusLabel(t, c.status).toLowerCase(),
              ].join(' · ')}
              trailing={mark(c.id)}
              onPress={() => onSelect?.(c.id)}
            />
          ))}
        </RowGroup>
        <Button variant="ghost" leadingIcon="qrCode" block onPress={onConnect}>
          {t(computers.length ? 'start.connectMore' : 'start.connectTitle')}
        </Button>
      </View>
    </Sheet>
  )
}

/**
 * A send to Buff with no subscription, in a store build (#994): what it gives — no price, no
 * «where». The work goes on (review M9): to the connected computer, or a computer gets connected.
 */
export function SubscriptionSheet({
  computer,
  onSendToComputer,
  onConnect,
  onClose,
}: {
  computer?: { name: string }
  onSendToComputer?: () => void
  onConnect?: () => void
  onClose?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <Sheet title={t('start.subTitle')} onClose={onClose}>
      <View style={{ gap: theme.space(3), paddingBottom: theme.space(2) }}>
        <Text tone="muted">{t('start.subText')}</Text>
        {computer ? (
          <Button variant="outline" size="lg" leadingIcon="cpu" block onPress={onSendToComputer}>
            {t('start.writeTo', { name: computer.name })}
          </Button>
        ) : (
          onConnect && (
            <Button variant="outline" size="lg" leadingIcon="qrCode" block onPress={onConnect}>
              {t('start.connectTitle')}
            </Button>
          )
        )}
        <Button variant="ghost" block onPress={onClose}>
          {t('start.understood')}
        </Button>
      </View>
    </Sheet>
  )
}
