/** @jsxRuntime automatic */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Button } from '../../Button.tsx'
import { Icon } from '../../Icon.tsx'
import { Choice } from '../../Choice.tsx'
import { Input } from '../../Field.tsx'
import { Text } from '../../Text.tsx'
import { useT, useTheme } from '../../theme.tsx'
import { DockFrame } from './docks.tsx'
import type { Question } from './model.ts'

/**
 * A plan waits for the person's word (R2-13): «Утвердить и начать» is one press — the answer the
 * engine's form calls `approve`; a remark typed under it sends the plan back to be changed.
 */
export function PlanDock({
  disabled = false,
  onReply,
}: {
  disabled?: boolean
  /** `['approve']`, or the remark as the one answer. */
  onReply?: (answers: string[]) => void
}) {
  const t = useT()
  const theme = useTheme()
  const [remark, setRemark] = useState('')
  return (
    <DockFrame
      icon="listChecks"
      title={t('buffcode.planTitle')}
      footer={
        <>
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled || !remark.trim()}
            onPress={() => onReply?.([remark.trim()])}
          >
            {t('buffcode.planRevise')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={disabled}
            onPress={() => onReply?.([PLAN_APPROVE])}
          >
            {t('buffcode.planApprove')}
          </Button>
        </>
      }
    >
      <Text tone="fg2">{t('buffcode.planText')}</Text>
      <View style={{ gap: theme.space(2) }}>
        <Input
          icon="pencil"
          rows={2}
          placeholder={t('buffcode.planRemark')}
          value={remark}
          onChangeText={setRemark}
          editable={!disabled}
          accessibilityLabel={t('buffcode.planRemark')}
        />
      </View>
    </DockFrame>
  )
}

/** The option of the engine's plan form that means «go ahead». */
export const PLAN_APPROVE = 'approve'

/**
 * The agent's questions, one at a time: options (one or several) and an own answer typed in
 * place; «Next» walks the questions, the last one replies. The picks are local visual state
 * until the reply.
 */
export function QuestionDock({
  questions,
  index = 0,
  disabled = false,
  onNext,
  onReply,
  onDismiss,
}: {
  questions: Question[]
  index?: number
  disabled?: boolean
  onNext?: (answers: string[]) => void
  onReply?: (answers: string[]) => void
  onDismiss?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const question = questions[index]
  const [picked, setPicked] = useState<string[]>([])
  const [custom, setCustom] = useState('')
  if (!question) return null
  const multiple = question.multiple === true
  const last = index >= questions.length - 1
  const answers = [...picked, ...(custom.trim() ? [custom.trim()] : [])]
  const toggle = (value: string) =>
    setPicked((v) =>
      multiple ? (v.includes(value) ? v.filter((x) => x !== value) : [...v, value]) : [value],
    )
  // Typing an own answer to a single-choice question is the choice.
  const typeOwn = (text: string) => {
    setCustom(text)
    if (!multiple && text.trim()) setPicked([])
  }
  return (
    <DockFrame
      icon="circleHelp"
      title={t('buffcode.questionTitle')}
      badge={
        questions.length > 1
          ? t('buffcode.questionOf', { n: index + 1, total: questions.length })
          : undefined
      }
      footer={
        <>
          <Button size="sm" variant="ghost" disabled={disabled} onPress={onDismiss}>
            {t('buffcode.dismiss')}
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={disabled || answers.length === 0}
            onPress={() => (last ? onReply?.(answers) : onNext?.(answers))}
          >
            {last ? t('buffcode.reply') : t('buffcode.next')}
          </Button>
        </>
      }
    >
      <Text>{question.text}</Text>
      <View style={{ gap: theme.space(2) }}>
        {question.options.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            hint={option.hint}
            picked={picked.includes(option.value)}
            multiple={multiple}
            disabled={disabled}
            onPress={() => toggle(option.value)}
          />
        ))}
        <Input
          icon="pencil"
          rows={2}
          placeholder={t('buffcode.ownAnswerPlaceholder')}
          value={custom}
          onChangeText={typeOwn}
          editable={!disabled}
          accessibilityLabel={t('buffcode.ownAnswer')}
        />
      </View>
    </DockFrame>
  )
}

/** How long the long-chat answer is kept: just now, for this chat, or for every chat (#1157). */
export type LongChatRemember = 'once' | 'chat' | 'always'

/**
 * The engine's question before a long chat goes on after a pause (#1145, #1157): its two answers
 * as the engine words them, and under them «don't ask again» — in this chat or anywhere. The
 * picked answer is then kept and applied without asking; settings bring the question back.
 */
export function LongChatDock({
  question,
  disabled = false,
  onReply,
  onDismiss,
}: {
  question: Question
  disabled?: boolean
  onReply?: (answer: string, remember: LongChatRemember) => void
  onDismiss?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [picked, setPicked] = useState<string>()
  const [remember, setRemember] = useState<LongChatRemember>('once')
  const flip = (scope: Exclude<LongChatRemember, 'once'>) =>
    setRemember((was) => (was === scope ? 'once' : scope))
  return (
    <DockFrame
      icon="history"
      title={t('buffcode.longChatTitle')}
      footer={
        <>
          {onDismiss && (
            <Button size="sm" variant="ghost" disabled={disabled} onPress={onDismiss}>
              {t('buffcode.dismiss')}
            </Button>
          )}
          <Button
            size="sm"
            variant="primary"
            disabled={disabled || picked === undefined}
            onPress={() => picked !== undefined && onReply?.(picked, remember)}
          >
            {t('buffcode.reply')}
          </Button>
        </>
      }
    >
      <Text>{question.text}</Text>
      <View style={{ gap: theme.space(2) }}>
        {question.options.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            hint={option.hint}
            picked={picked === option.value}
            disabled={disabled}
            onPress={() => setPicked(option.value)}
          />
        ))}
      </View>
      <View style={{ gap: theme.space(1) }}>
        <Remember
          label={t('buffcode.longChatNotHere')}
          on={remember === 'chat'}
          disabled={disabled}
          onPress={() => flip('chat')}
        />
        <Remember
          label={t('buffcode.longChatNever')}
          on={remember === 'always'}
          disabled={disabled}
          onPress={() => flip('always')}
        />
        {remember === 'always' && (
          <Text variant="caption" tone="muted">
            {t('buffcode.longChatNeverHint')}
          </Text>
        )}
      </View>
    </DockFrame>
  )
}

/** A quiet «don't ask again» check: smaller than an answer, so it never reads as one. */
function Remember({
  label,
  on,
  disabled,
  onPress,
}: {
  label: string
  on: boolean
  disabled: boolean
  onPress: () => void
}) {
  const theme = useTheme()
  const c = theme.colors
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled }}
      aria-checked={on}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(2),
        minHeight: theme.touch,
        opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: on ? c.primary : c.borderStrong,
          backgroundColor: on ? c.primary : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {on && <Icon name="check" size={10} color={c.primaryForeground} strokeWidth={3} />}
      </View>
      <Text variant="caption" tone="fg2">
        {label}
      </Text>
    </Pressable>
  )
}
