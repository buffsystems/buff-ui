/** @jsxRuntime automatic */
import { Search } from 'lucide-react'
import { Button } from '../Button.tsx'
import { Dialog, DialogBody, DialogFooter } from '../Dialog.tsx'
import { SettingsGroup } from '../SettingsLayout.tsx'
import { StatusRow } from '../StatusRow.tsx'
import { useLocale } from '../locale.tsx'
import type { HarnessResultGroup, HarnessScope } from '../../shared/harness-import-model.ts'
import type { Locale } from '../../shared/locale.ts'
import { groupTitle, harnessTr } from './harness-strings.ts'

/** The chats coming over in the background (#1138): one quiet line, work goes on under it. */
export function HarnessProgress({
  locale,
  done,
  total,
}: {
  locale?: Locale
  done: number
  total: number
}) {
  const t = harnessTr(useLocale(locale))
  return (
    <StatusRow busy aside={t('progressOf', { done, total })}>
      {t('progress')}
    </StatusRow>
  )
}

/** What came of the move, group by group: brought over, already here, skipped and why, what came over not whole. */
export function HarnessResult({
  locale,
  open,
  scope,
  groups,
  onClose,
}: {
  locale?: Locale
  open: boolean
  scope: HarnessScope
  groups: readonly HarnessResultGroup[]
  onClose: () => void
}) {
  const t = harnessTr(useLocale(locale))
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())} title={t('result')}>
      <DialogBody>
        <ul className="ui-harness__result">
          {groups.map((group) => (
            <li key={group.kind} className="ui-harness__result-group">
              <span className="ui-harness__name">{t(groupTitle(group.kind, scope))}</span>
              <span className="ui-harness__muted">
                {[
                  t('moved', { n: group.moved }),
                  t('already', { n: group.already }),
                  t('skipped', { n: group.skipped.length }),
                ].join(' · ')}
              </span>
              {group.skipped.length > 0 && (
                <ul className="ui-harness__skips">
                  {group.skipped.map((skip, at) => (
                    // Two chats may share a name («untitled chat»): the place keeps them apart.
                    <li key={at}>
                      <span className="ui-harness__item-name">{skip.name}</span>
                      <span className="ui-harness__crit">{skip.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
              {group.notes && group.notes.length > 0 && (
                <ul className="ui-harness__skips">
                  {group.notes.map((note, at) => (
                    <li key={at}>
                      <span className="ui-harness__item-name">{note.name}</span>
                      <span className="ui-harness__muted">{note.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </DialogBody>
      <DialogFooter>
        <Button variant="primary" size="sm" onClick={onClose}>
          {t('done')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

/** Settings → Import: the section that runs the same offer by hand. */
export function HarnessImportSection({
  locale,
  disabled = false,
  onFind,
}: {
  locale?: Locale
  disabled?: boolean
  onFind?: () => void
}) {
  const t = harnessTr(useLocale(locale))
  return (
    <SettingsGroup title={t('section')} hint={t('sectionHint')}>
      <div>
        <Button leadingIcon={Search} disabled={disabled} onClick={onFind}>
          {t('sectionAction')}
        </Button>
      </div>
    </SettingsGroup>
  )
}
