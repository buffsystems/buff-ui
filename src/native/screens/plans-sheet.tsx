/** @jsxRuntime automatic */
// Buff's plans with their monthly prices (#994): shown only outside App Store and Google Play —
// the host decides by where the app came from. The site is named; there is no way to pay here.
import '../strings/plans.ts'
import { View } from 'react-native'
import { Button } from '../Button.tsx'
import { Card } from '../Card.tsx'
import { Icon } from '../Icon.tsx'
import { rubles } from '../i18n.ts'
import { Sheet } from '../Sheet.tsx'
import { Text } from '../Text.tsx'
import { useLocale, useT, useTheme } from '../theme.tsx'

/** A plan as the phone shows it: names and the monthly price from the admin, its size. */
export interface StartPlan {
  code: string
  name: string
  /** Roubles a month. */
  price: number
  /** How many times the smallest plan's limit. */
  size: number
}

/** «В 3 раза» / «В 10 раз» — the Russian count of times. */
function sizeKey(size: number): string {
  const tail = size % 10
  const teen = size % 100 >= 11 && size % 100 <= 14
  return !teen && tail >= 2 && tail <= 4 ? 'plans.size' : 'plans.sizeMany'
}

/** Buff's plans: what each gives and costs, and where a subscription is taken — the site. */
export function PlansSheet({
  plans,
  current,
  onSite,
  onClose,
}: {
  plans: StartPlan[]
  /** «Открыть buff.systems» (review M9): the site, where a subscription is taken. */
  onSite?: () => void
  /** The person's plan code, marked. */
  current?: string
  onClose?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  return (
    <Sheet title={t('plans.title')} onClose={onClose}>
      <View style={{ gap: theme.space(3), paddingBottom: theme.space(2) }}>
        <Text tone="muted">{t('plans.text')}</Text>
        {plans.length === 0 ? (
          <Text tone="muted">{t('plans.none')}</Text>
        ) : (
          plans.map((p) => (
            <Card key={p.code} tone={p.code === current ? 'card' : 'muted'}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(3) }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="heading">
                    {p.code === current ? `${p.name} · ${t('plans.yours')}` : p.name}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {p.size > 1 ? t(sizeKey(p.size), { size: p.size }) : t('plans.base')}
                  </Text>
                </View>
                <Text variant="label">{t('plans.price', { price: rubles(p.price, locale) })}</Text>
              </View>
            </Card>
          ))
        )}
        <Card tone="muted">
          <View style={{ flexDirection: 'row', gap: theme.space(3) }}>
            <Icon name="globe" size={18} color={theme.colors.mutedForeground} />
            <Text variant="caption" tone="fg2" style={{ flex: 1 }}>
              {t('plans.where')}
            </Text>
          </View>
        </Card>
        {onSite && (
          <Button variant="primary" size="lg" leadingIcon="externalLink" block onPress={onSite}>
            {t('plans.site')}
          </Button>
        )}
      </View>
    </Sheet>
  )
}
