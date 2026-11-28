/** @jsxRuntime automatic */
// Deleting one's own account (#764, Apple 5.1.1(v)): what goes with it, the paid days that go
// too, an organisation's owner told what to do first; a code from the e-mail confirms it (the
// code step is the sign-in's, with its own title and the red button).
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Callout } from '../../Feedback.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

export function DeleteAccountScreen({
  until,
  error,
  busy = false,
  onSendCode,
  onBack,
}: {
  /** A paid subscription in force until this day (written for the reader); absent — none. */
  until?: string
  /** The service's refusal (an organisation's owner…), as it said it. */
  error?: string
  busy?: boolean
  onSendCode?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  return (
    <>
      <TopBar title={t('account.deleteTitle')} onBack={onBack} />
      <Screen padded>
        <View style={{ gap: theme.space(4), paddingTop: theme.space(2) }}>
          <Text>{t('account.deleteText')}</Text>
          <Text tone="muted">{t('account.deleteComputers')}</Text>
          {until && <Callout tone="warn">{t('account.deletePaid', { date: until })}</Callout>}
          {error && <Callout tone="crit">{error}</Callout>}
          <Button variant="destructive" block loading={busy} onPress={onSendCode}>
            {t('account.deleteSend')}
          </Button>
          <Button variant="ghost" block disabled={busy} onPress={onBack}>
            {t('account.deleteCancel')}
          </Button>
        </View>
      </Screen>
    </>
  )
}
