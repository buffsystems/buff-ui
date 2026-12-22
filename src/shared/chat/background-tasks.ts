// The background tasks a chat holds (#1226), in words. Pure.
import type { BackgroundTask } from '../chat-model.ts'
import type { Translate } from './dictionary.ts'
import { span } from './words.ts'

/** «Команда · 4 мин 12 с»; a machine that does not say when it started — the kind alone. */
export const taskLine = (task: BackgroundTask, now: number, t: Translate): string =>
  [t(`tasks.${task.kind}`), task.started !== undefined && span(now - task.started, t)]
    .filter(Boolean)
    .join(' · ')
