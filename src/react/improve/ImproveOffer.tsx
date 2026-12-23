/** @jsxRuntime automatic */
import { Bot, FileLock2, ShieldCheck } from 'lucide-react'
import { Button } from '../Button.tsx'
import { Dialog, DialogBody, DialogFooter } from '../Dialog.tsx'
import { useLocale } from '../locale.tsx'
import { improveWords, type ImproveWords } from '../../shared/improve-words.ts'

/** What happens to a chat that is handed over: said wherever one is sent. */
export function ImprovePoints({ t }: { t: ImproveWords }) {
  return (
    <ul className="ui-improve__points">
      <li>
        <ShieldCheck aria-hidden />
        <span>{t('pointConsent')}</span>
      </li>
      <li>
        <Bot aria-hidden />
        <span>{t('pointPeople')}</span>
      </li>
      <li>
        <FileLock2 aria-hidden />
        <span>{t('pointWhole')}</span>
      </li>
    </ul>
  )
}

/**
 * The offer to share past chats (#1237), once every so many new chats. Escape is «ask me later»:
 * only the button says no for good.
 */
export function ImproveOffer({
  open,
  onShare,
  onLater,
  onDecline,
}: {
  open: boolean
  onShare: () => void
  onLater: () => void
  onDecline: () => void
}) {
  const t = improveWords(useLocale())
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onLater())}
      title={t('offerTitle')}
      description={t('offerLead')}
      hideClose
      keepOnOutsidePress
    >
      <DialogBody>
        <ImprovePoints t={t} />
      </DialogBody>
      <DialogFooter stack>
        <Button variant="ghost" size="sm" onClick={onDecline}>
          {t('decline')}
        </Button>
        {/* The focus starts on the answer that settles nothing: Enter pressed by chance is no answer. */}
        <Button variant="outline" size="sm" autoFocus onClick={onLater}>
          {t('later')}
        </Button>
        <Button variant="primary" size="sm" onClick={onShare}>
          {t('share')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

/** The answer to «I won’t share». */
export function ImproveThanks({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = improveWords(useLocale())
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onClose())}
      title={t('thanksTitle')}
      description={t('thanksText')}
      size="sm"
      hideClose
    >
      <DialogFooter>
        <Button variant="primary" size="sm" onClick={onClose}>
          {t('thanksOk')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

/** One chat from its own menu: what happens to it, and the send. */
export function ImproveOne({
  open,
  title,
  onSend,
  onClose,
}: {
  open: boolean
  title: string
  onSend: () => void
  onClose: () => void
}) {
  const t = improveWords(useLocale())
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? undefined : onClose())}
      title={t('oneTitle')}
      description={t('oneLead')}
    >
      <DialogBody>
        <p className="ui-improve__chat">{title}</p>
        <ImprovePoints t={t} />
      </DialogBody>
      <DialogFooter>
        <Button variant="ghost" size="sm" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button variant="primary" size="sm" onClick={onSend}>
          {t('oneSend')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
