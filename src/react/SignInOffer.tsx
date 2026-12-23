/** @jsxRuntime automatic */
import { X } from 'lucide-react'
import { signInOfferWords } from '../shared/sign-in-offer-words.ts'
import { BrandMark } from './BrandMark.tsx'
import { Button } from './Button.tsx'
import { cx } from './cx.ts'
import { IconButton } from './IconButton.tsx'
import { useLocale } from './locale.tsx'

/**
 * A quiet offer to sign in to code.buff.systems (#1238), over the message box while there is no
 * model to answer with. It opens nothing by itself and takes no focus; closed, it stays closed —
 * the host remembers that, and the sign-in stays in the settings.
 */
export function SignInOffer({
  onSignIn,
  onOwnProvider,
  onClose,
  className,
}: {
  onSignIn: () => void
  onOwnProvider: () => void
  onClose: () => void
  className?: string
}) {
  const t = signInOfferWords(useLocale())
  return (
    <section aria-label={t('title')} className={cx('ui-sign-in-offer', className)}>
      <BrandMark size={28} className="ui-sign-in-offer__mark" />
      <div className="ui-sign-in-offer__text">
        <div className="ui-sign-in-offer__title">{t('title')}</div>
        <div className="ui-sign-in-offer__note">{t('text')}</div>
      </div>
      <div className="ui-sign-in-offer__actions">
        <Button variant="outline" size="sm" data-action="sign-in" onClick={onSignIn}>
          {t('signIn')}
        </Button>
        <Button variant="ghost" size="sm" data-action="own-provider" onClick={onOwnProvider}>
          {t('own')}
        </Button>
      </div>
      <IconButton
        icon={X}
        size="xs"
        className="ui-sign-in-offer__close"
        aria-label={t('close')}
        onClick={onClose}
      />
    </section>
  )
}
