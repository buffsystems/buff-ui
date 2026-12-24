/** @jsxRuntime automatic */
import { useState, type ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Callout } from '../../Feedback.tsx'
import { Field, Input } from '../../Field.tsx'
import { Icon } from '../../Icon.tsx'
import { Screen, TopBar } from '../../Screen.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/** The frame of the account forms: a title bar, the fields, the refusal in the server's words. */
function Form({
  title,
  text,
  error,
  onBack,
  children,
}: {
  title: string
  text?: string
  error?: string
  onBack?: () => void
  children: ReactNode
}) {
  const theme = useTheme()
  return (
    <>
      <TopBar title={title} onBack={onBack} />
      <Screen padded>
        <View style={{ gap: theme.space(4), paddingTop: theme.space(2) }}>
          {text ? <Text tone="muted">{text}</Text> : null}
          {error ? <Callout tone="crit">{error}</Callout> : null}
          {children}
        </View>
      </Screen>
    </>
  )
}

/** Sign in: the login and the password; the code from the e-mail follows where the install asks. */
export function SignInScreen({
  login,
  password,
  error,
  busy = false,
  onLogin,
  onPassword,
  onSubmit,
  onRegister,
  onForgot,
  onBack,
  site = false,
}: {
  login: string
  password: string
  /** The first screen of the chat's website (#964): says what the site is, not where the machine shows up. */
  site?: boolean
  /** Why the sign-in was refused, as the server said it. */
  error?: string
  busy?: boolean
  onLogin?: (text: string) => void
  onPassword?: (text: string) => void
  onSubmit?: () => void
  onRegister?: () => void
  /** «Забыли пароль?» (FL-05): a new password by a code from the e-mail. */
  onForgot?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const ready = login.trim().length > 0 && password.length > 0
  return (
    <Form
      title={t('account.signInTitle')}
      text={t(site ? 'account.signInSiteText' : 'account.signInText')}
      error={error}
      onBack={onBack}
    >
      <Field label={t('account.login')}>
        <Input
          icon="user"
          value={login}
          onChangeText={onLogin}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="next"
          editable={!busy}
          accessibilityLabel={t('account.login')}
        />
      </Field>
      <Field label={t('account.password')}>
        <Input
          icon="lock"
          value={password}
          onChangeText={onPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={ready ? onSubmit : undefined}
          editable={!busy}
          accessibilityLabel={t('account.password')}
        />
      </Field>
      <Button variant="primary" block loading={busy} disabled={!ready} onPress={onSubmit}>
        {t('account.signIn')}
      </Button>
      {onForgot && (
        <Button variant="ghost" block disabled={busy} onPress={onForgot}>
          {t('account.forgot')}
        </Button>
      )}
      {onRegister && (
        <Button variant="ghost" block disabled={busy} onPress={onRegister}>
          {t('account.noAccount')}
        </Button>
      )}
    </Form>
  )
}

/** «0:29» — what is left before the code can be sent again. */
const wait = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/**
 * The code from the e-mail: the second step of a sign-in, of a registration and of a password
 * recovery — there with the new password under the code. A letter that did not come is asked
 * for again from here (FL-06), once the service's wait is over.
 */
export function CodeScreen({
  email,
  sender,
  code,
  error,
  busy = false,
  onCode,
  onSubmit,
  onBack,
  newPassword,
  onNewPassword,
  onResend,
  resendIn = 0,
  deleting = false,
}: {
  /** Where the code went, as the server shows it (masked). */
  email?: string
  /** The address the mail comes from, to find it. */
  sender?: string
  code: string
  error?: string
  busy?: boolean
  onCode?: (text: string) => void
  onSubmit?: () => void
  onBack?: () => void
  /** A password recovery: the new password is set with the code. */
  newPassword?: string
  onNewPassword?: (text: string) => void
  /** «Отправить ещё раз»; absent — the step offers none. */
  onResend?: () => void
  /** Seconds before the code can be sent again; 0 — now. */
  resendIn?: number
  /** The code deletes the account (#764): its own title, the red «Удалить аккаунт». */
  deleting?: boolean
}) {
  const t = useT()
  const ready = code.trim().length >= 4 && (newPassword === undefined || newPassword.length > 0)
  return (
    <Form
      title={t(deleting ? 'account.deleteTitle' : 'account.codeTitle')}
      text={email ? t('account.codeText', { email }) : t('account.codeTextNoEmail')}
      error={error}
      onBack={onBack}
    >
      <Field
        label={t('account.code')}
        hint={sender ? t('account.codeSender', { sender }) : undefined}
      >
        <Input
          icon="mail"
          value={code}
          onChangeText={onCode}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          autoFocus
          maxLength={12}
          returnKeyType="go"
          onSubmitEditing={ready ? onSubmit : undefined}
          editable={!busy}
          accessibilityLabel={t('account.code')}
        />
      </Field>
      {newPassword !== undefined && (
        <Field label={t('account.newPassword')}>
          <Input
            icon="lock"
            value={newPassword}
            onChangeText={onNewPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!busy}
            accessibilityLabel={t('account.newPassword')}
          />
        </Field>
      )}
      <Button
        variant={deleting ? 'destructive' : 'primary'}
        block
        loading={busy}
        disabled={!ready}
        onPress={onSubmit}
      >
        {t(
          deleting
            ? 'account.delete'
            : newPassword === undefined
              ? 'account.confirm'
              : 'account.setPassword',
        )}
      </Button>
      {onResend && (
        <Button variant="ghost" block disabled={busy || resendIn > 0} onPress={onResend}>
          {resendIn > 0 ? t('account.resendIn', { time: wait(resendIn) }) : t('account.resend')}
        </Button>
      )}
    </Form>
  )
}

/** A forgotten password (FL-05): the login or the e-mail; a code goes to the account's address. */
export function ForgotScreen({
  login,
  error,
  busy = false,
  onLogin,
  onSubmit,
  onBack,
}: {
  login: string
  error?: string
  busy?: boolean
  onLogin?: (text: string) => void
  onSubmit?: () => void
  onBack?: () => void
}) {
  const t = useT()
  const ready = login.trim().length > 0
  return (
    <Form
      title={t('account.forgotTitle')}
      text={t('account.forgotText')}
      error={error}
      onBack={onBack}
    >
      <Field label={t('account.login')}>
        <Input
          icon="user"
          value={login}
          onChangeText={onLogin}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          keyboardType="email-address"
          returnKeyType="go"
          onSubmitEditing={ready ? onSubmit : undefined}
          editable={!busy}
          accessibilityLabel={t('account.login')}
        />
      </Field>
      <Button variant="primary" block loading={busy} disabled={!ready} onPress={onSubmit}>
        {t('account.forgotSend')}
      </Button>
    </Form>
  )
}

/** A new account: the e-mail, a password, the agreement and the consent to the transfer
 *  abroad; the code follows. A login only where the client asks for one (#994: the service
 *  makes one up when none is given). */
export function RegisterScreen({
  email,
  login,
  password,
  accepted,
  abroad,
  news,
  error,
  busy = false,
  onEmail,
  onLogin,
  onPassword,
  onAccept,
  onAbroad,
  onNews,
  onTerms,
  onPrivacy,
  onSubmit,
  onSignIn,
  onBack,
  invite,
}: {
  email: string
  /** The login field; absent — no field, the service makes the login up (#994). */
  login?: string
  password: string
  /** The agreement checkbox: the server refuses a registration without it. */
  accepted: boolean
  /** The consent to the transfer abroad — its own checkbox (#964): a consent is a document of
   *  its own; the server refuses a registration without it as well. */
  abroad: boolean
  /** The letters about what Buff Code can do (#978): the person's own choice, never required;
   *  absent — not offered. */
  news?: boolean
  error?: string
  busy?: boolean
  onEmail?: (text: string) => void
  onLogin?: (text: string) => void
  onPassword?: (text: string) => void
  onAccept?: (accepted: boolean) => void
  onAbroad?: (abroad: boolean) => void
  onNews?: (news: boolean) => void
  /** The documents the checkbox names: the app opens them outside. */
  onTerms?: () => void
  onPrivacy?: () => void
  onSubmit?: () => void
  onSignIn?: () => void
  onBack?: () => void
  /** A friend's invitation (#976), under the password: the one kept, or a field for a code. */
  invite?: ReactNode
}) {
  const t = useT()
  const theme = useTheme()
  // What is missing is said per field once the person tried to sign up (FL-07): a button that
  // is only disabled does not say which field is wrong.
  const [tried, setTried] = useState(false)
  const [shown, setShown] = useState(false)
  const wrong = {
    email: !/^\S+@\S+\.\S+$/.test(email.trim()) ? t('account.needEmail') : undefined,
    login: login !== undefined && !login.trim() ? t('account.needLogin') : undefined,
    password: password.length < PASSWORD_MIN ? t('account.passwordRule') : undefined,
    consent: !(accepted && abroad) ? t('account.needConsent') : undefined,
  }
  const ready = !wrong.email && !wrong.login && !wrong.password && !wrong.consent
  const said = <K extends keyof typeof wrong>(key: K) =>
    tried && wrong[key] ? { error: wrong[key] } : {}
  return (
    <Form
      title={t('account.registerTitle')}
      text={t('account.registerText')}
      error={error}
      onBack={onBack}
    >
      <Field label={t('account.email')} {...said('email')}>
        <Input
          icon="mail"
          value={email}
          onChangeText={onEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          editable={!busy}
          invalid={tried && !!wrong.email}
          accessibilityLabel={t('account.email')}
        />
      </Field>
      {login !== undefined && (
        <Field label={t('account.newLogin')} hint={t('account.newLoginHint')} {...said('login')}>
          <Input
            icon="user"
            value={login}
            onChangeText={onLogin}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            editable={!busy}
            invalid={tried && !!wrong.login}
            accessibilityLabel={t('account.newLogin')}
          />
        </Field>
      )}
      <Field label={t('account.password')} hint={t('account.passwordRule')} {...said('password')}>
        <Input
          icon="lock"
          value={password}
          onChangeText={onPassword}
          secureTextEntry={!shown}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!busy}
          invalid={tried && !!wrong.password}
          accessibilityLabel={t('account.password')}
          trailing={
            <IconButton
              icon="eye"
              size="sm"
              label={t(shown ? 'account.hidePassword' : 'account.showPassword')}
              onPress={() => setShown((v) => !v)}
            />
          }
        />
      </Field>
      {invite}
      <View style={{ gap: theme.space(2) }}>
        {/* One line with its links inside (FL-07): a bordered row followed by two rows that
            looked like navigation read as three separate things. */}
        <Consent
          picked={accepted}
          disabled={busy}
          label={t('account.accept')}
          onPress={() => onAccept?.(!accepted)}
        >
          {t('account.agree')} <Link onPress={onTerms}>{t('account.termsInline')}</Link>{' '}
          {t('account.and')} <Link onPress={onPrivacy}>{t('account.privacyInline')}</Link>
        </Consent>
        <Consent
          picked={abroad}
          disabled={busy}
          label={t('account.abroad')}
          onPress={() => onAbroad?.(!abroad)}
        >
          {t('account.abroad')}
        </Consent>
        {news !== undefined && (
          <Consent
            picked={news}
            disabled={busy}
            label={t('account.news')}
            onPress={() => onNews?.(!news)}
          >
            {t('account.news')}
          </Consent>
        )}
        {tried && wrong.consent && (
          <Text variant="caption" tone="destructive" accessibilityLiveRegion="polite">
            {wrong.consent}
          </Text>
        )}
      </View>
      <Button
        variant="primary"
        block
        loading={busy}
        onPress={() => (ready ? onSubmit?.() : setTried(true))}
      >
        {t('account.register')}
      </Button>
      {onSignIn && (
        <Button variant="ghost" block disabled={busy} onPress={onSignIn}>
          {t('account.haveAccount')}
        </Button>
      )}
    </Form>
  )
}

/** The shortest password the service takes. */
const PASSWORD_MIN = 8

/** A link inside a sentence: a document that opens outside. */
function Link({ onPress, children }: { onPress?: () => void; children: ReactNode }) {
  const theme = useTheme()
  return (
    <Text
      accessibilityRole="link"
      onPress={onPress}
      style={{ color: theme.colors.primary, textDecorationLine: 'underline' }}
    >
      {children}
    </Text>
  )
}

/** A consent: a checkbox and its sentence, links in it and all — one line, no card around it. */
function Consent({
  picked,
  disabled = false,
  label,
  onPress,
  children,
}: {
  picked: boolean
  disabled?: boolean
  /** The whole sentence, for a screen reader. */
  label: string
  onPress?: () => void
  children: ReactNode
}) {
  const theme = useTheme()
  const c = theme.colors
  return (
    <View style={{ flexDirection: 'row', gap: theme.space(2), opacity: disabled ? 0.5 : 1 }}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: picked, disabled }}
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        hitSlop={12}
        style={{
          width: 22,
          height: 22,
          marginTop: 1,
          borderRadius: 5,
          borderWidth: 2,
          borderColor: picked ? c.primary : c.borderStrong,
          backgroundColor: picked ? c.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {picked && <Icon name="check" size={13} color={c.primaryForeground} strokeWidth={3} />}
      </Pressable>
      <Text tone="fg2" style={{ flex: 1 }}>
        {children}
      </Text>
    </View>
  )
}
