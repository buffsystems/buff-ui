/** @jsxRuntime automatic */
import { useState } from 'react'
import { Button } from '../Button.tsx'
import { Dialog, DialogBody, DialogFooter } from '../Dialog.tsx'
import { useLocale } from '../locale.tsx'
import { harnessDefaultPick, type HarnessOfferView } from '../../shared/harness-import-model.ts'
import type { Locale } from '../../shared/locale.ts'
import { HarnessGroupRow } from './HarnessGroupRow.tsx'
import { harnessTr } from './harness-strings.ts'

/**
 * The offer to bring a Claude Code and Codex setup over to Buff Code (#1138): on the machine's
 * first start, and on a project's first opening. A group is ticked whole or item by item (a
 * project's chats one by one). Either answer is final — Escape too is «Не переносить»; the host
 * remembers it, and Settings → Import runs the offer again.
 */
export function HarnessOffer({
  locale: localeProp,
  open,
  offer,
  expanded = [],
  picked: pickedAtStart,
  onMove,
  onDecline,
}: {
  locale?: Locale
  open: boolean
  offer: HarnessOfferView
  /** Groups (by kind) and items with parts (by key) shown unfolded. */
  expanded?: string[]
  /** Picked when it opens (keys of leaves); everything that can be, by default. */
  picked?: string[]
  /** The picked leaves' keys. */
  onMove: (keys: string[]) => void
  onDecline: () => void
}) {
  const t = harnessTr(useLocale(localeProp))
  const [picked, setPicked] = useState<ReadonlySet<string>>(() =>
    pickedAtStart ? new Set(pickedAtStart) : harnessDefaultPick(offer.groups),
  )
  const machine = offer.scope === 'machine'
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onDecline())}
      title={machine ? t('offerMachine') : t('offerProject', { project: offer.project ?? '' })}
      description={machine ? t('offerMachineLead') : t('offerProjectLead')}
      size="lg"
      hideClose
      keepOnOutsidePress
    >
      <DialogBody>
        <div className="ui-harness__groups">
          {offer.groups.map((group) => (
            <HarnessGroupRow
              key={group.kind}
              group={group}
              scope={offer.scope}
              picked={picked}
              onPick={setPicked}
              expanded={expanded}
              t={t}
            />
          ))}
        </div>
        <p className="ui-harness__later">{t('later')}</p>
      </DialogBody>
      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onDecline}>
          {t('decline')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={picked.size === 0}
          onClick={() => onMove([...picked])}
        >
          {t('move')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
