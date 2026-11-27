/** @jsxRuntime automatic */
import { useState } from 'react'
import { View } from 'react-native'
import { Button } from '../../Button.tsx'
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
