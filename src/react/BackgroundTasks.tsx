/** @jsxRuntime automatic */
import { useState } from 'react'
import { Bot, ChevronDown, Layers, SquareTerminal } from 'lucide-react'
import { taskLine } from '../shared/chat/background-tasks.ts'
import { chatWords } from '../shared/chat/dictionary.ts'
import type { BackgroundTask } from '../shared/chat-model.ts'
import { useNow } from '../shared/use-now.ts'
import { Button } from './Button.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { useLocale } from './locale.tsx'
import { Popover, PopoverContent, PopoverTrigger } from './Popover.tsx'

export interface BackgroundTasksProps {
  tasks: readonly BackgroundTask[]
  /** The turn is over: the agent goes on by itself when a task ends. */
  waits?: boolean
  onStop?: (id: string) => void
  /** Open at first (stories). */
  defaultOpen?: boolean
}

function TaskList({
  tasks,
  onStop,
}: {
  tasks: readonly BackgroundTask[]
  onStop?: (id: string) => void
}) {
  const t = chatWords(useLocale())
  const now = useNow()
  return (
    <ul className="ui-bg-tasks__list">
      {tasks.map((task) => (
        <li key={task.id} className="ui-bg-tasks__task">
          {task.kind === 'agent' ? <Bot aria-hidden /> : <SquareTerminal aria-hidden />}
          <span className="ui-bg-tasks__text">
            <span className="ui-bg-tasks__name" title={task.title}>
              {task.title}
            </span>
            <span className="ui-bg-tasks__meta">{taskLine(task, now, t)}</span>
          </span>
          {onStop && (
            <Button
              size="sm"
              aria-label={`${t('tasks.stop')}: ${task.title}`}
              onClick={() => onStop(task.id)}
            >
              {t('tasks.stop')}
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

/**
 * The background tasks a chat holds (#1226), over the message box: their count, and under a press
 * each of them — what goes on, for how long, and «Stop», asked about first.
 */
export function BackgroundTasks({
  tasks,
  waits = false,
  onStop,
  defaultOpen = false,
}: BackgroundTasksProps) {
  const t = chatWords(useLocale())
  const [asked, setAsked] = useState<string | null>(null)
  // A task that ended while its question was up has nothing left to stop.
  const stopping = tasks.find((task) => task.id === asked)
  if (tasks.length === 0) return null
  return (
    <div className="ui-bg-tasks">
      <Popover defaultOpen={defaultOpen}>
        <PopoverTrigger className="ui-bg-tasks__line">
          <Layers aria-hidden />
          <span>{t('tasks.count', { n: tasks.length })}</span>
          <ChevronDown aria-hidden />
        </PopoverTrigger>
        <PopoverContent side="top" align="start" aria-label={t('tasks.title')}>
          <TaskList tasks={tasks} {...(onStop ? { onStop: setAsked } : {})} />
        </PopoverContent>
      </Popover>
      <ConfirmDialog
        open={!!stopping}
        title={t('tasks.stopTitle')}
        message={stopping && t('tasks.stopText', { name: stopping.title })}
        confirmLabel={t('tasks.stop')}
        danger
        onConfirm={() => {
          setAsked(null)
          if (stopping) onStop?.(stopping.id)
        }}
        onCancel={() => setAsked(null)}
      />
      {waits && <span role="status">{t('tasks.waits')}</span>}
    </div>
  )
}
