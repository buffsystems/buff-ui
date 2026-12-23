/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Badge } from '../../Badge.tsx'
import { Button, IconButton } from '../../Button.tsx'
import { Row, RowGroup } from '../../Row.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import { TickBox } from '../../TickBox.tsx'
import '../../strings/harness.ts'
import {
  improveGroups,
  improveTick,
  improveToggle,
  type ImproveChat,
  type ImproveGroup,
} from '../../../shared/improve-model.ts'
import { improveWords } from '../../../shared/improve-words.ts'

interface Picking {
  picked: ReadonlySet<string>
  onPick: (next: Set<string>) => void
}

/** A row that stands for many chats: its tick, its name, how many of them are picked. */
function ManyRow({
  title,
  chats,
  picking,
  unfolded,
  onUnfold,
}: {
  title: string
  chats: ImproveChat[]
  picking: Picking
  unfolded?: boolean
  onUnfold?: () => void
}) {
  const t = useT()
  const say = improveWords(useLocale())
  const tick = improveTick(chats, picking.picked)
  const press = () => picking.onPick(improveToggle(chats, picking.picked))
  const count = chats.filter((chat) => picking.picked.has(chat.id)).length
  return (
    <Row
      leading={<TickBox label={title} tick={tick} onPress={press} />}
      title={title}
      titleEnd={
        <Badge>
          {tick === 'some' ? say('partOf', { picked: count, total: chats.length }) : chats.length}
        </Badge>
      }
      {...(onUnfold
        ? {
            actions: (
              <IconButton
                icon={unfolded ? 'chevronDown' : 'chevronRight'}
                label={t(unfolded ? 'harness.hide' : 'harness.show')}
                onPress={onUnfold}
              />
            ),
          }
        : {})}
    />
  )
}

function Group({
  group,
  picking,
  unfolded,
}: {
  group: ImproveGroup
  picking: Picking
  unfolded: boolean
}) {
  const theme = useTheme()
  const say = improveWords(useLocale())
  const [open, setOpen] = useState(unfolded)
  return (
    <View>
      <ManyRow
        title={group.project ?? say('noProject')}
        chats={group.chats}
        picking={picking}
        unfolded={open}
        onUnfold={() => setOpen((was) => !was)}
      />
      {open &&
        group.chats.map((chat) => {
          const press = () => picking.onPick(improveToggle([chat], picking.picked))
          return (
            <View
              key={chat.id}
              style={{
                paddingLeft: theme.space(5),
                borderTopWidth: 1,
                borderTopColor: theme.colors.border,
              }}
            >
              <Row
                leading={
                  <TickBox
                    label={chat.title}
                    tick={picking.picked.has(chat.id) ? 'all' : 'none'}
                    onPress={press}
                  />
                }
                title={chat.title}
                subtitle={chat.changed ? `${chat.when} · ${say('changed')}` : chat.when}
                onPress={press}
              />
            </View>
          )
        })}
    </View>
  )
}

/** Which past chats to send: by project, every one ticked at first; the button names how many go. */
export function ImprovePickScreen({
  chats,
  picked: pickedAtStart,
  expanded,
  onSend,
  onMenu,
  onBack,
}: {
  chats: ImproveChat[]
  /** Ticked at first; all, by default. */
  picked?: string[]
  /** Projects shown unfolded; the first one, by default. */
  expanded?: (string | null)[]
  onSend?: (ids: string[]) => void
  onMenu?: () => void
  onBack?: () => void
}) {
  const theme = useTheme()
  const say = improveWords(useLocale())
  const [picked, setPicked] = useState<ReadonlySet<string>>(
    () => new Set(pickedAtStart ?? chats.map((chat) => chat.id)),
  )
  const picking: Picking = { picked, onPick: setPicked }
  const groups = improveGroups(chats)
  const unfolded = expanded ?? groups.slice(0, 1).map((group) => group.project)
  return (
    <>
      <TopBar title={say('pickTitle')} onMenu={onMenu} onBack={onBack} />
      <Screen scroll>
        <View style={{ padding: theme.space(4), gap: theme.space(3) }}>
          <Text tone="fg2">{say(chats.length ? 'pickLead' : 'nothing')}</Text>
          {chats.length > 0 && (
            <RowGroup>
              <ManyRow title={say('pickAll')} chats={chats} picking={picking} />
            </RowGroup>
          )}
          {chats.length > 0 && (
            <RowGroup>
              {groups.map((group) => (
                <Group
                  key={group.project ?? ''}
                  group={group}
                  picking={picking}
                  unfolded={unfolded.includes(group.project)}
                />
              ))}
            </RowGroup>
          )}
        </View>
      </Screen>
      <View
        style={{
          padding: theme.space(4),
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          backgroundColor: theme.colors.background,
        }}
      >
        <Button
          block
          variant="primary"
          disabled={picked.size === 0}
          onPress={() => onSend?.([...picked])}
        >
          {say.send(picked.size)}
        </Button>
      </View>
    </>
  )
}
