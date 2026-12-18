// Откат чата к сообщению (#1159): одни слова и одно решение для окна, веба и телефона — что
// спросить перед откатом и что сказать после него. Чистые функции: словарь передаётся.
import type { Locale, Translate } from './dictionary.ts'
import { plural } from './words.ts'

/** Файл, который откат вернёт к прежнему виду, как его видит машина. */
export interface RevertFile {
  readonly path: string
  /** Строки, если машина их посчитала. */
  readonly added?: number
  readonly removed?: number
  readonly status?: 'added' | 'deleted' | 'modified'
  /** Файл менялся уже после сообщения — не в чате; откат эти правки затрёт. */
  readonly external?: boolean
}

/**
 * Что откат сделает с файлами. `snapshots: false` — машина не хранит прежний вид файлов (папка
 * не под git или снимки выключены): откатится только переписка, файлы останутся как есть.
 */
export interface RevertPreview {
  readonly snapshots: boolean
  readonly files: readonly RevertFile[]
}

/** Вопрос перед откатом. `chatOnly` — третий путь «только переписку», когда файлы вернутся. */
export interface RevertPrompt {
  readonly title: string
  readonly text: string
  readonly confirm: string
  readonly chatOnly?: string
  /** Откат затрёт правки, сделанные вне чата: кнопка опасная. */
  readonly danger: boolean
}

export function revertPrompt(preview: RevertPreview, t: Translate): RevertPrompt {
  const said = t('revert.text')
  if (!preview.snapshots)
    return {
      title: t('revert.titleChat'),
      text: `${said} ${t('revert.noSnapshots')}`,
      confirm: t('revert.confirm'),
      danger: false,
    }
  if (!preview.files.length)
    return {
      title: t('revert.titleChat'),
      text: `${said} ${t('revert.noFiles')}`,
      confirm: t('revert.confirm'),
      danger: false,
    }
  const danger = preview.files.some((file) => file.external)
  return {
    title: t('revert.title'),
    text: `${said} ${t(danger ? 'revert.filesEdited' : 'revert.files')}`,
    confirm: t(danger ? 'revert.confirmEdited' : 'revert.confirm'),
    chatOnly: t('revert.chatOnly'),
    danger,
  }
}

/** Пометка файла в списке: «новый · +42 −3», «менялся вне чата»; строки — только посчитанные. */
export function revertFileNote(file: RevertFile, t: Translate): string | undefined {
  const lines = [file.added ? `+${file.added}` : '', file.removed ? `−${file.removed}` : '']
    .filter(Boolean)
    .join(' ')
  const status =
    file.status === 'added' ? t('revert.new') : file.status === 'deleted' ? t('revert.deleted') : ''
  return (
    [file.external ? t('revert.external') : '', status, lines].filter(Boolean).join(' · ') ||
    undefined
  )
}

/** Строка над полем ввода после отката: что вернулось и как сделать откат окончательным. */
export function revertedLine(files: number, t: Translate, locale: Locale): string {
  const head = files > 0 ? plural('reverted.files', files, t, locale) : t('reverted.chat')
  return `${head} ${t('reverted.final')}`
}
