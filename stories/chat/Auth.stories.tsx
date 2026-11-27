import { useState, type ReactNode } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  AuthCard,
  AuthForm,
  AuthLinks,
  Button,
  Checkbox,
  Dialog,
  Field,
  Input,
  OtpInput,
  PasswordInput,
  Tabs,
} from '../../src/react/index.ts'
import { appFrame, Mark, useChatWords } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'

/**
 * Signing in over the working shell: one small dialog (the whole screen on a phone) whose
 * steps are sign-in, the e-mail code, registration and password recovery.
 */
const meta = {
  title: 'Chat/Auth',
  component: AuthCard,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof AuthCard>

export default meta
type Story = StoryObj<typeof meta>

const link = (text: string): ReactNode => (
  <a className="ui-link" href="#legal" onClick={(e) => e.preventDefault()}>
    {text}
  </a>
)

function Frame({
  title,
  lead,
  legal = false,
  children,
}: {
  title?: string
  lead?: string
  legal?: boolean
  children: ReactNode
}) {
  const w = useChatWords()
  return (
    <>
      <ShellDemo signedIn={false} />
      <Dialog
        open
        onOpenChange={() => {}}
        title={w.authDialog}
        size="sm"
        hideTitle
        phonePage
        align="top"
      >
        <AuthCard
          mark={<Mark />}
          name={w.brand}
          title={title}
          lead={lead}
          footer={
            legal ? (
              <>
                {w.legalStart} {link(w.terms)} {w.and} {link(w.privacy)}.
              </>
            ) : undefined
          }
        >
          {children}
        </AuthCard>
      </Dialog>
    </>
  )
}

function Switcher({ value }: { value: 'in' | 'up' }) {
  const w = useChatWords()
  return (
    <Tabs
      label={w.authTabs}
      variant="pill"
      value={value}
      onValueChange={() => {}}
      items={[
        { id: 'in', label: w.authSignIn },
        { id: 'up', label: w.authRegister },
      ]}
    />
  )
}

function SignInDemo({ error = false }: { error?: boolean }) {
  const w = useChatWords()
  return (
    <Frame lead={w.authLead} legal>
      <Switcher value="in" />
      <AuthForm onSubmit={(e) => e.preventDefault()}>
        <Field label={w.login}>
          <Input autoComplete="username" defaultValue={error ? 'chat966a' : ''} />
        </Field>
        <Field label={w.password} error={error ? w.wrongPassword : undefined}>
          <PasswordInput autoComplete="current-password" defaultValue={error ? 'qwerty12' : ''} />
        </Field>
        <Button type="submit" variant="primary">
          {w.submitSignIn}
        </Button>
      </AuthForm>
      <AuthLinks>
        <Button variant="link">{w.forgot}</Button>
      </AuthLinks>
    </Frame>
  )
}

function CodeDemo({ error = false, waiting = true }: { error?: boolean; waiting?: boolean }) {
  const w = useChatWords()
  const [code, setCode] = useState(error ? '417902' : '417')
  return (
    <Frame title={w.codeTitle} lead={w.codeLead}>
      <AuthForm onSubmit={(e) => e.preventDefault()}>
        <Field label={w.codeLabel} group hideLabel error={error ? w.codeWrong : undefined}>
          <OtpInput value={code} onChange={setCode} label={w.codeLabel} invalid={error} autoFocus />
        </Field>
        <Button type="submit" variant="primary">
          {w.confirm}
        </Button>
      </AuthForm>
      <AuthLinks>
        <Button variant="link">{w.back}</Button>
        {waiting ? (
          <span className="ui-note">{w.resendIn}</span>
        ) : (
          <Button variant="link">{w.resend}</Button>
        )}
      </AuthLinks>
    </Frame>
  )
}

function RegisterDemo({ error = false }: { error?: boolean }) {
  const w = useChatWords()
  return (
    <Frame lead={w.authLead}>
      <Switcher value="up" />
      <AuthForm onSubmit={(e) => e.preventDefault()}>
        <Field label={w.email}>
          <Input type="email" autoComplete="email" defaultValue="anna@example.com" />
        </Field>
        <Field label={w.login}>
          <Input autoComplete="username" defaultValue="anna" />
        </Field>
        <Field label={w.password} hint={w.passwordRule}>
          <PasswordInput autoComplete="new-password" defaultValue="correct horse" />
        </Field>
        <div className="ui-field">
          <Checkbox
            aria-invalid={error || undefined}
            aria-describedby={error ? 'agree-error' : undefined}
            label={
              <>
                {w.agree} {link(w.terms)} {w.and} {link(w.privacy)}
              </>
            }
          />
          {error && (
            <span id="agree-error" role="alert" className="ui-field__error">
              {w.needAgree}
            </span>
          )}
        </div>
        <Button type="submit" variant="primary">
          {w.submitRegister}
        </Button>
      </AuthForm>
    </Frame>
  )
}

function RecoverDemo({ step }: { step: 'start' | 'set' }) {
  const w = useChatWords()
  const [code, setCode] = useState('')
  return (
    <Frame title={w.recoverTitle} lead={step === 'start' ? w.recoverLead : w.codeLead}>
      <AuthForm onSubmit={(e) => e.preventDefault()}>
        {step === 'start' ? (
          <Field label={w.login}>
            <Input autoComplete="username" />
          </Field>
        ) : (
          <>
            <Field label={w.codeLabel} group>
              <OtpInput value={code} onChange={setCode} label={w.codeLabel} autoFocus />
            </Field>
            <Field label={w.newPassword} hint={w.passwordRule}>
              <PasswordInput autoComplete="new-password" />
            </Field>
          </>
        )}
        <Button type="submit" variant="primary">
          {step === 'start' ? w.recoverSubmit : w.recoverSet}
        </Button>
      </AuthForm>
      <AuthLinks>
        <Button variant="link">{w.back}</Button>
      </AuthLinks>
    </Frame>
  )
}

const args = { mark: null, name: '', title: '', children: null }

export const SignIn: Story = { args, render: () => <SignInDemo /> }
/** A refusal goes under the password, in a sentence; recovery is one link away. */
export const SignInError: Story = { args, render: () => <SignInDemo error /> }
/** Six cells; a pasted code fills them all; «send again» counts down. */
export const Code: Story = { args, render: () => <CodeDemo /> }
export const CodeError: Story = { args, render: () => <CodeDemo error waiting={false} /> }
export const Register: Story = { args, render: () => <RegisterDemo /> }
export const RegisterError: Story = { args, render: () => <RegisterDemo error /> }
export const RecoverStart: Story = { args, render: () => <RecoverDemo step="start" /> }
export const RecoverSet: Story = { args, render: () => <RecoverDemo step="set" /> }
