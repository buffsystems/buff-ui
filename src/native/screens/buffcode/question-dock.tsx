/** @jsxRuntime automatic */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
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

/** What the person picked and typed for one question, before the answers are sent. */
interface Draft {
  picked: string[]
  custom: string
}

const EMPTY: Draft = { picked: [], custom: '' }

/** Where one answer is asked, a picked option is it; what was typed before stays in the field. */
const answersOf = (draft: Draft = EMPTY, multiple = false): string[] => {
  const own = draft.custom.trim()
  if (!own || (!multiple && draft.picked.length > 0)) return draft.picked
  return [...draft.picked, own]
}

/** Unsent answers by the ask's id: a permission asked meanwhile or a look at another chat takes
 *  the dock off the screen, not the answers. */
const kept = new Map<string, { tab: number; drafts: Draft[] }>()

/**
 * The agent's questions, one at a time: options (one or several) and an own answer typed in
 * place. The arrows in the title row walk the questions freely (#1240), answered or not; the
 * answers go together, once every question has one — the first without is opened otherwise.
 */
export function QuestionDock({
  id,
  questions,
  index = 0,
  disabled = false,
  onReply,
  onDismiss,
}: {
  /** The ask: its unsent answers are kept under this name. */
  id?: string
  questions: Question[]
  /** The question it opens at. */
  index?: number
  disabled?: boolean
  /** The answers of every question, in their order. */
  onReply?: (answers: string[][]) => void
  onDismiss?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const [{ tab, drafts }, setState] = useState(
    () => (id !== undefined && kept.get(id)) || { tab: index, drafts: [] as Draft[] },
  )
  /** The question the person was brought to because it has no answer yet. */
  const [missed, setMissed] = useState<number>()
  const question = questions[tab]
  if (!question) return null
  const save = (next: { tab: number; drafts: Draft[] }) => {
    if (id !== undefined) kept.set(id, next)
    setState(next)
  }
  const go = (to: number) => save({ tab: to, drafts })
  const draft = drafts[tab] ?? EMPTY
  const change = (next: Draft) =>
    save({ tab, drafts: questions.map((_, i) => (i === tab ? next : (drafts[i] ?? EMPTY))) })
  const multiple = question.multiple === true
  const total = questions.length
  const answers = questions.map((q, i) => answersOf(drafts[i], q.multiple))
  const without = answers.findIndex((a) => a.length === 0)
  const answered = answers[tab]!.length > 0
  const reply = without === -1 || tab === total - 1
  const toggle = (value: string) =>
    change({
      ...draft,
      picked: !multiple
        ? [value]
        : draft.picked.includes(value)
          ? draft.picked.filter((x) => x !== value)
          : [...draft.picked, value],
    })
  // Typing an own answer to a single-choice question is the choice.
  const typeOwn = (custom: string) =>
    change({ picked: !multiple && custom.trim() ? [] : draft.picked, custom })
  const press = () => {
    if (!reply) return go(tab + 1)
    if (without !== -1) {
      setMissed(without)
      return go(without)
    }
    if (id !== undefined) kept.delete(id)
    onReply?.(answers)
  }
  const dismiss = () => {
    if (id !== undefined) kept.delete(id)
    onDismiss?.()
  }
  const place = t('buffcode.questionOf', { n: tab + 1, total })
  return (
    <DockFrame
      // Each question opens at its top.
      key={tab}
      icon="circleHelp"
      title={t('buffcode.questionTitle')}
      summary={question.text}
      {...(total > 1
        ? {
            badge: place,
            steps: (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <IconButton
                  icon="chevronLeft"
                  size="sm"
                  label={t('buffcode.questionPrevious')}
                  disabled={tab === 0}
                  onPress={() => go(tab - 1)}
                />
                <Text variant="caption" tone="muted">
                  {place}
                </Text>
                <IconButton
                  icon="chevronRight"
                  size="sm"
                  label={t('buffcode.questionNext')}
                  disabled={tab === total - 1}
                  onPress={() => go(tab + 1)}
                />
              </View>
            ),
          }
        : {})}
      footer={
        <>
          {onDismiss && (
            <Button size="sm" variant="ghost" disabled={disabled} onPress={dismiss}>
              {t('buffcode.dismiss')}
            </Button>
          )}
          <Button size="sm" variant="primary" disabled={disabled || !answered} onPress={press}>
            {reply ? t('buffcode.reply') : t('buffcode.next')}
          </Button>
        </>
      }
    >
      {missed === tab && !answered && (
        <Text variant="caption" tone="muted" accessibilityLiveRegion="polite">
          {t('buffcode.questionMissed')}
        </Text>
      )}
      <Text>{question.text}</Text>
      <View style={{ gap: theme.space(2) }}>
        {question.options.map((option) => (
          <Choice
            key={option.value}
            label={option.label}
            hint={option.hint}
            picked={draft.picked.includes(option.value)}
            multiple={multiple}
            disabled={disabled}
            onPress={() => toggle(option.value)}
          />
        ))}
        <Input
          icon="pencil"
          rows={2}
          placeholder={t('buffcode.ownAnswerPlaceholder')}
          value={draft.custom}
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
      summary={question.text}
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
