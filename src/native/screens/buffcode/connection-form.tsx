/** @jsxRuntime automatic */
import { View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { Field, Input } from '../../Field.tsx'
import '../../strings/connections.ts'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'

/**
 * A header or an environment variable. A saved one is known by its name alone — its value never
 * leaves the machine: an empty `value` keeps it, a typed one replaces it.
 */
export interface ConnectionPair {
  name: string
  value: string
  saved?: boolean
}

/** What the form holds (#1185): the connection's real fields, by its kind. */
export interface ConnectionForm {
  kind: 'remote' | 'local'
  name: string
  /** A connection by an address. */
  url: string
  headers: ConnectionPair[]
  /** A connection started by a command: the program and its arguments, one per line. */
  command: string
  cwd: string
  environment: ConnectionPair[]
}

export type ConnectionErrors = Partial<
  Record<'name' | 'url' | 'headers' | 'command' | 'environment', string>
>

/** What a connection's form opens with. */
export function connectionForm(c: {
  name: string
  kind?: 'remote' | 'local'
  url?: string
  headers?: readonly string[]
  command?: readonly string[]
  cwd?: string
  environment?: readonly string[]
}): ConnectionForm {
  const saved = (names: readonly string[] = []): ConnectionPair[] =>
    names.map((name) => ({ name, value: '', saved: true }))
  return {
    kind: c.kind ?? 'remote',
    name: c.name,
    url: c.url ?? '',
    headers: saved(c.headers),
    command: (c.command ?? []).join('\n'),
    cwd: c.cwd ?? '',
    environment: saved(c.environment),
  }
}

const WORDS = {
  headers: {
    title: 'conn.headers',
    hint: 'conn.headersHint',
    add: 'conn.headerAdd',
    drop: 'conn.headerDrop',
    nameAt: 'conn.headerNameAt',
    valueAt: 'conn.headerValueAt',
  },
  environment: {
    title: 'conn.env',
    hint: 'conn.envHint',
    add: 'conn.envAdd',
    drop: 'conn.envDrop',
    nameAt: 'conn.envNameAt',
    valueAt: 'conn.envValueAt',
  },
} as const

/** Headers or variables: the saved ones by name, each replaced or removed; new ones added. */
function Pairs({
  of,
  pairs,
  error,
  onChange,
}: {
  of: keyof typeof WORDS
  pairs: ConnectionPair[]
  error?: string
  onChange: (pairs: ConnectionPair[]) => void
}) {
  const t = useT()
  const theme = useTheme()
  const words = WORDS[of]
  const patch = (at: number, change: Partial<ConnectionPair>) =>
    onChange(pairs.map((pair, index) => (index === at ? { ...pair, ...change } : pair)))
  const drop = (at: number) => onChange(pairs.filter((_, index) => index !== at))
  return (
    <Field label={t(words.title)} hint={t(words.hint)} {...(error ? { error } : {})}>
      <View style={{ gap: theme.space(3) }}>
        {pairs.map((pair, at) => (
          <View key={at} style={{ gap: theme.space(2) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space(2) }}>
              <View style={{ flex: 1 }}>
                {pair.saved ? (
                  <Text variant="mono">{pair.name}</Text>
                ) : (
                  <Input
                    value={pair.name}
                    onChangeText={(name) => patch(at, { name })}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholder={t('conn.pairName')}
                    invalid={!!error}
                    accessibilityLabel={t(words.nameAt, { n: at + 1 })}
                  />
                )}
              </View>
              <IconButton
                icon="x"
                label={t(words.drop, { name: pair.saved ? pair.name : String(at + 1) })}
                onPress={() => drop(at)}
              />
            </View>
            <Input
              value={pair.value}
              onChangeText={(value) => patch(at, { value })}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              placeholder={t(pair.saved ? 'conn.pairKept' : 'conn.pairValue')}
              accessibilityLabel={
                pair.saved
                  ? t('conn.pairNew', { name: pair.name })
                  : t(words.valueAt, { n: at + 1 })
              }
            />
          </View>
        ))}
        <Button
          variant="outline"
          leadingIcon="plus"
          onPress={() => onChange([...pairs, { name: '', value: '' }])}
        >
          {t(words.add)}
        </Button>
      </View>
    </Field>
  )
}

/** The fields of a connection, by its kind; `errors` are shown once the person tried to save. */
export function ConnectionFields({
  value,
  errors,
  onChange,
}: {
  value: ConnectionForm
  errors: ConnectionErrors
  onChange: (patch: Partial<ConnectionForm>) => void
}) {
  const t = useT()
  return (
    <>
      <Field
        label={t('conn.name')}
        hint={t('conn.nameHint')}
        {...(errors.name ? { error: errors.name } : {})}
      >
        <Input
          value={value.name}
          onChangeText={(name) => onChange({ name })}
          autoCapitalize="none"
          autoCorrect={false}
          invalid={!!errors.name}
          accessibilityLabel={t('conn.name')}
        />
      </Field>
      {value.kind === 'remote' ? (
        <>
          <Field label={t('conn.url')} {...(errors.url ? { error: errors.url } : {})}>
            <Input
              value={value.url}
              onChangeText={(url) => onChange({ url })}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder="https://"
              invalid={!!errors.url}
              accessibilityLabel={t('conn.url')}
            />
          </Field>
          <Pairs
            of="headers"
            pairs={value.headers}
            {...(errors.headers ? { error: errors.headers } : {})}
            onChange={(headers) => onChange({ headers })}
          />
        </>
      ) : (
        <>
          <Field
            label={t('conn.command')}
            hint={t('conn.commandHint')}
            {...(errors.command ? { error: errors.command } : {})}
          >
            <Input
              value={value.command}
              onChangeText={(command) => onChange({ command })}
              autoCapitalize="none"
              autoCorrect={false}
              rows={4}
              invalid={!!errors.command}
              accessibilityLabel={t('conn.command')}
            />
          </Field>
          <Field label={t('conn.cwd')} hint={t('conn.cwdHint')}>
            <Input
              value={value.cwd}
              onChangeText={(cwd) => onChange({ cwd })}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={t('conn.cwd')}
            />
          </Field>
          <Pairs
            of="environment"
            pairs={value.environment}
            {...(errors.environment ? { error: errors.environment } : {})}
            onChange={(environment) => onChange({ environment })}
          />
        </>
      )}
    </>
  )
}
