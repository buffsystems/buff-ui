/** @jsxRuntime automatic */
import { useState } from 'react'
import { Button } from '../Button.tsx'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../Collapsible.tsx'
import { Dialog, DialogBody, DialogFooter } from '../Dialog.tsx'
import { useLocale } from '../locale.tsx'
import { Checkbox, Count } from '../Surface.tsx'
import {
  improveGroups,
  improveTick,
  improveToggle,
  type ImproveChat,
} from '../../shared/improve-model.ts'
import { improveWords, type ImproveWords } from '../../shared/improve-words.ts'

interface Picking {
  picked: ReadonlySet<string>
  onPick: (next: Set<string>) => void
  t: ImproveWords
}

/** A tick over many chats: all, some (the dash) or none. */
function ManyTick({
  label,
  chats,
  picking,
}: {
  label: string
  chats: ImproveChat[]
  picking: Picking
}) {
  const tick = improveTick(chats, picking.picked)
  return (
    <Checkbox
      aria-label={label}
      checked={tick === 'all'}
      ref={(el: HTMLInputElement | null) => {
        if (el) el.indeterminate = tick === 'some'
      }}
      onChange={() => picking.onPick(improveToggle(chats, picking.picked))}
    />
  )
}

function Amount({ chats, picking }: { chats: ImproveChat[]; picking: Picking }) {
  const count = chats.filter((chat) => picking.picked.has(chat.id)).length
  return (
    <Count>
      {improveTick(chats, picking.picked) === 'some'
        ? picking.t('partOf', { picked: count, total: chats.length })
        : chats.length}
    </Count>
  )
}

/**
 * Which past chats to send (#1237): by project, every one ticked when it opens. Chats already sent
 * and unchanged since are not in the list; the button names how many go.
 */
export function ImprovePick({
  open,
  chats,
  picked: pickedAtStart,
  expanded,
  onSend,
  onClose,
}: {
  open: boolean
  chats: ImproveChat[]
  /** Ticked when it opens; all, by default. */
  picked?: string[]
  /** Projects shown unfolded; the first one, by default. */
  expanded?: (string | null)[]
  onSend: (ids: string[]) => void
  onClose: () => void
}) {
  const t = improveWords(useLocale())
  const [picked, setPicked] = useState<ReadonlySet<string>>(
    () => new Set(pickedAtStart ?? chats.map((chat) => chat.id)),
  )
  const picking: Picking = { picked, onPick: setPicked, t }
  const groups = improveGroups(chats)
  const unfolded = expanded ?? groups.slice(0, 1).map((group) => group.project)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onClose())}
      title={t('pickTitle')}
      description={t(chats.length ? 'pickLead' : 'nothing')}
      size="lg"
      keepOnOutsidePress
      phonePage
    >
      <DialogBody>
        {chats.length > 0 && (
          <div className="ui-improve__all">
            <ManyTick label={t('pickAll')} chats={chats} picking={picking} />
            <span className="ui-improve__name">{t('pickAll')}</span>
            <Amount chats={chats} picking={picking} />
          </div>
        )}
        <div className="ui-improve__groups">
          {groups.map((group) => {
            const name = group.project ?? t('noProject')
            return (
              <Collapsible
                key={name}
                className="ui-improve__group"
                defaultOpen={unfolded.includes(group.project)}
              >
                <div className="ui-improve__head">
                  <ManyTick label={name} chats={group.chats} picking={picking} />
                  <CollapsibleTrigger className="ui-improve__trigger">
                    <span className="ui-improve__name">{name}</span>
                    <Amount chats={group.chats} picking={picking} />
                  </CollapsibleTrigger>
                </div>
                <CollapsibleContent>
                  <ul className="ui-improve__chats">
                    {group.chats.map((chat) => (
                      <li key={chat.id}>
                        <label className="ui-improve__row">
                          <Checkbox
                            checked={picked.has(chat.id)}
                            onChange={() => setPicked(improveToggle([chat], picked))}
                          />
                          <span className="ui-improve__text">
                            <span className="ui-improve__title">{chat.title}</span>
                            {chat.changed && (
                              <span className="ui-improve__changed">{t('changed')}</span>
                            )}
                          </span>
                          <span className="ui-improve__when">{chat.when}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={picked.size === 0}
          onClick={() => onSend([...picked])}
        >
          {t.send(picked.size)}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
