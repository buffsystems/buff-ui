/** @jsxRuntime automatic */
/*
  The empty chat's greeting (#994, #1074): the mark, «Чем займёмся?» and the starters under it. The
  start screen and a new chat on a machine open on the same words, so a new chat reads as an empty
  chat, not a form.
*/
import '../strings/start.ts'
import { View } from 'react-native'
import { Chip } from '../Chip.tsx'
import { Icon } from '../Icon.tsx'
import type { StarterOffer } from '../../shared/chat-model.ts'
import { Text } from '../Text.tsx'
import { useT, useTheme } from '../theme.tsx'

/** The starters under the greeting: a tap puts the words into the box. */
export const START_IDEAS = ['plan', 'compare', 'write', 'script'] as const
export type StartIdea = (typeof START_IDEAS)[number]
const IDEA_KEY: Record<StartIdea, string> = {
  plan: 'start.ideaPlan',
  compare: 'start.ideaCompare',
  write: 'start.ideaWrite',
  script: 'start.ideaScript',
}

/** The greeting: the mark, the question, and for a guest one line of what the agent does. */
export function Greeting({ guest = false }: { guest?: boolean }) {
  const t = useT()
  const theme = useTheme()
  return (
    <View style={{ alignItems: 'center', gap: theme.space(3), paddingHorizontal: theme.space(6) }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: theme.colors.brandSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name="brain" size={28} color={theme.colors.primary} />
      </View>
      <Text variant="title" align="center">
        {t('start.greeting')}
      </Text>
      {guest && (
        <Text tone="muted" align="center">
          {t('start.lead')}
        </Text>
      )}
    </View>
  )
}

/**
 * The starters (#993): the host's offers, or the built-in ideas where it has none. A tap hands the
 * host which one (an idea or an offer's id) and the words for the box. `null` — the host has not
 * answered yet (#1088): nothing, rather than the built-in ideas its offers then replace.
 */
export function Starters({
  offers = [],
  onIdea,
}: {
  offers?: StarterOffer[] | null
  onIdea?: (idea: string, words: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  if (!offers) return null
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: theme.space(2),
        paddingHorizontal: theme.space(4),
      }}
    >
      {offers.length > 0
        ? offers.map((offer) => (
            <Chip key={offer.id} onPress={() => onIdea?.(offer.id, offer.prompt)}>
              {offer.label}
            </Chip>
          ))
        : START_IDEAS.map((idea) => (
            <Chip key={idea} onPress={() => onIdea?.(idea, t(`${IDEA_KEY[idea]}Text`))}>
              {t(IDEA_KEY[idea])}
            </Chip>
          ))}
    </View>
  )
}
