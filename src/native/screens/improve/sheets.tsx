/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Card } from '../../Card.tsx'
import { Icon } from '../../Icon.tsx'
import type { IconName } from '../../icons.ts'
import { Sheet } from '../../Sheet.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useTheme } from '../../theme.tsx'
import { improveWords, type ImproveWord } from '../../../shared/improve-words.ts'

// «Помочь улучшить модель» (#1237) on the phone: the offer, the answer to a refusal, one chat.

const POINTS: { icon: IconName; word: ImproveWord }[] = [
  { icon: 'shieldCheck', word: 'pointConsent' },
  { icon: 'bot', word: 'pointPeople' },
  { icon: 'lock', word: 'pointWhole' },
]

function Points() {
  const theme = useTheme()
  const t = improveWords(useLocale())
  return (
    <View style={{ gap: theme.space(3) }}>
      {POINTS.map(({ icon, word }) => (
        <View key={word} style={{ flexDirection: 'row', gap: theme.space(3) }}>
          <View style={{ paddingTop: 2 }}>
            <Icon name={icon} size={18} color={theme.colors.primary} />
          </View>
          <Text style={{ flex: 1 }}>{t(word)}</Text>
        </View>
      ))}
    </View>
  )
}

/** The offer to share past chats. Closing it is «ask me later»; only the button says no for good. */
export function ImproveOfferSheet({
  onShare,
  onLater,
  onDecline,
}: {
  onShare?: () => void
  onLater?: () => void
  onDecline?: () => void
}) {
  const theme = useTheme()
  const t = improveWords(useLocale())
  return (
    <Sheet
      title={t('offerTitle')}
      onClose={onLater}
      footer={
        <View style={{ gap: theme.space(2) }}>
          <Button block variant="primary" onPress={onShare}>
            {t('share')}
          </Button>
          <Button block variant="outline" onPress={onLater}>
            {t('later')}
          </Button>
          <Button block variant="ghost" onPress={onDecline}>
            {t('decline')}
          </Button>
        </View>
      }
    >
      <Text tone="fg2">{t('offerLead')}</Text>
      <Points />
    </Sheet>
  )
}

/** The answer to «I won’t share». */
export function ImproveThanksSheet({ onClose }: { onClose?: () => void }) {
  const t = improveWords(useLocale())
  return (
    <Sheet
      title={t('thanksTitle')}
      onClose={onClose}
      footer={
        <Button block variant="primary" onPress={onClose}>
          {t('thanksOk')}
        </Button>
      }
    >
      <Text tone="fg2">{t('thanksText')}</Text>
    </Sheet>
  )
}

/** One chat from its own menu: what happens to it, and the send. */
export function ImproveOneSheet({
  title,
  onSend,
  onClose,
}: {
  title: string
  onSend?: () => void
  onClose?: () => void
}) {
  const t = improveWords(useLocale())
  return (
    <Sheet
      title={t('oneTitle')}
      onClose={onClose}
      footer={
        <Button block variant="primary" onPress={onSend}>
          {t('oneSend')}
        </Button>
      }
    >
      <Text tone="fg2">{t('oneLead')}</Text>
      <Card>
        <Text style={{ fontWeight: '600' }}>{title}</Text>
      </Card>
      <Points />
    </Sheet>
  )
}
