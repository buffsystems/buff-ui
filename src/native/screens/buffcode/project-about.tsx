/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Card } from '../../Card.tsx'
import { Icon } from '../../Icon.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import '../../strings/project.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { Gutter } from './shell.tsx'

/**
 * The head of a project's page (#1008), as with the market's leaders: what the project is about
 * — a card that opens «Изменить сведения», «Добавить пояснение» while there is none — and its
 * instructions for the agent, «Добавить инструкции» while there are none. `instructions`
 * absent — not known yet (an old machine has none): no row for them.
 */
export function ProjectAbout({
  description,
  instructions,
  disabled = false,
  onDetails,
  onInstructions,
}: {
  description?: string
  instructions?: string
  disabled?: boolean
  onDetails?: () => void
  onInstructions?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const about = description?.trim()
  const told = instructions?.trim()
  return (
    <Gutter gap={theme.space(2)}>
      {onDetails && (
        <Card
          padded={false}
          accessibilityLabel={`${t('project.about')}: ${about || t('project.aboutAdd')}`}
          {...(disabled ? {} : { onPress: onDetails })}
        >
          <View
            style={{
              flexDirection: 'row',
              gap: theme.space(3),
              padding: theme.space(4),
              opacity: disabled ? 0.5 : 1,
            }}
          >
            <View style={{ paddingTop: 2 }}>
              <Icon name={about ? 'info' : 'plus'} size={18} color={theme.colors.mutedForeground} />
            </View>
            <Text tone={about ? 'fg2' : 'muted'} numberOfLines={3} style={{ flex: 1 }}>
              {about || t('project.aboutAdd')}
            </Text>
          </View>
        </Card>
      )}
      {onInstructions && instructions !== undefined && (
        <RowGroup>
          <Row
            icon={told ? 'fileText' : 'plus'}
            title={t(told ? 'project.instructions' : 'project.instructionsAdd')}
            {...(told ? { subtitle: told } : { subtitle: t('project.instructionsHint') })}
            chevron
            disabled={disabled}
            onPress={onInstructions}
          />
        </RowGroup>
      )}
    </Gutter>
  )
}
