/** @jsxRuntime automatic */
/*
  The archive of chats (#1219), as in the Buff Code window: chats put away leave the lists for a
  folded part under them. From there a chat is restored — or deleted, which nowhere else is offered.
*/
import { useState } from 'react'
import { Button } from '../../Button.tsx'
import { RowGroup } from '../../Row.tsx'
import { useT, useTheme } from '../../theme.tsx'
import type { BcSession } from './model.ts'
import { SessionRow } from './sessions.tsx'
import { Gutter } from './shell.tsx'

export function ArchivedSessions({
  sessions,
  onOpen,
  onMore,
}: {
  sessions: BcSession[]
  onOpen?: (id: string) => void
  onMore?: (id: string) => void
}) {
  const t = useT()
  const theme = useTheme()
  const [open, setOpen] = useState(false)
  if (sessions.length === 0) return null
  return (
    <Gutter gap={theme.space(2)}>
      <Button
        variant="ghost"
        block
        leadingIcon={open ? 'chevronDown' : 'chevronRight'}
        onPress={() => setOpen(!open)}
      >
        {t('buffcode.archive', { n: sessions.length })}
      </Button>
      {open && (
        <RowGroup>
          {sessions.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              onPress={() => onOpen?.(session.id)}
              {...(onMore ? { onMore: () => onMore(session.id) } : {})}
            />
          ))}
        </RowGroup>
      )}
    </Gutter>
  )
}
