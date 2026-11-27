/** @jsxRuntime automatic */
import type { FormHTMLAttributes, ReactNode, Ref } from 'react'
import { cx } from './cx.ts'

/**
 * The content of a sign-in dialog or page (#969): the product's mark and name, what this step
 * is, the step itself, and a quiet footer (the legal links). It has no surface of its own — put
 * it in a `Dialog` (`hideTitle`, `phonePage`) or on a `Card`.
 */
export function AuthCard({
  mark,
  name,
  title,
  lead,
  footer,
  className,
  children,
}: {
  /** The product's mark, 32px. */
  mark: ReactNode
  /** The product's name beside the mark. */
  name: ReactNode
  /** What this step is: «Код из письма». Left out where the content names itself (tabs). */
  title?: ReactNode
  /** One sentence under the title. */
  lead?: ReactNode
  footer?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cx('ui-auth', className)}>
      <div className="ui-auth__brand">
        <span className="ui-auth__mark" aria-hidden>
          {mark}
        </span>
        <span className="ui-auth__name">{name}</span>
      </div>
      <div className="ui-auth__body">
        {(title || lead) && (
          <div className="ui-auth__head">
            {title && <h2 className="ui-auth__title">{title}</h2>}
            {lead && <p className="ui-auth__lead">{lead}</p>}
          </div>
        )}
        {children}
        {footer && <div className="ui-auth__footer">{footer}</div>}
      </div>
    </div>
  )
}

/** A step's form: its fields in a column, the submit button across its width. */
export function AuthForm({
  className,
  ...props
}: FormHTMLAttributes<HTMLFormElement> & { ref?: Ref<HTMLFormElement> }) {
  return <form noValidate className={cx('ui-auth__form', className)} {...props} />
}

/** A row under a form: a quiet link or two («Забыли пароль?», «Отправить ещё раз»). */
export function AuthLinks({ children }: { children: ReactNode }) {
  return <div className="ui-auth__links">{children}</div>
}
