/*
  Import of chats from other AI services (#973): what the import screens of the phone, the web
  and the window draw — the machine's import records as plain data, and how to get an export
  out of each service. Presentational: nothing here knows how a record was fetched.
*/
import type { Locale } from './locale.ts'

export type ImportSource = 'chatgpt' | 'claude' | 'deepseek' | 'grok'

export const IMPORT_SOURCES: readonly ImportSource[] = ['chatgpt', 'claude', 'deepseek', 'grok']

/** The services' own names. */
export const IMPORT_SOURCE_NAMES: Record<ImportSource, string> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  deepseek: 'DeepSeek',
  grok: 'Grok',
}

export interface ImportProjectView {
  id: string
  name: string
  chats: number
  /** Made by this import (not there before it). */
  created: boolean
  /** The service gave no name (ChatGPT): the person is offered to name it. */
  unnamed: boolean
}

export interface ImportView {
  id: string
  /** Unknown until the archive is read. */
  source: ImportSource | null
  file: string
  state: 'running' | 'done' | 'failed'
  /** Epoch, ms. */
  started: number
  total: number
  passed: number
  imported: number
  /** Came with an earlier import of the same chats. */
  skipped: number
  /** Chats outside projects. */
  personal: number
  projects: ImportProjectView[]
  /** Memory notes added. */
  memory: number
  /** Pictures and files the chats refer to that the archive does not hold. */
  missing: { pictures: number; files: number }
  /** Why the import failed, in words. */
  error?: string
}

/** How far the import is, 0..1; unknown size — 0. */
export function importProgress(view: Pick<ImportView, 'passed' | 'total' | 'state'>): number {
  if (view.state !== 'running') return 1
  return view.total > 0 ? Math.min(1, view.passed / view.total) : 0
}

type Steps = Record<Locale, string[]>

/** How to get the export archive out of each service — the steps the person follows there. */
export const IMPORT_GUIDES: Record<ImportSource, { link: string; steps: Steps }> = {
  chatgpt: {
    link: 'https://chatgpt.com/#settings/DataControls',
    steps: {
      ru: [
        'Откройте chatgpt.com, нажмите на своё имя внизу слева и выберите «Настройки».',
        'Откройте «Элементы управления данными» и нажмите «Экспорт данных» → «Подтвердить экспорт».',
        'Дождитесь письма от OpenAI со ссылкой — обычно в течение часа. Ссылка действует 24 часа.',
        'Скачайте архив .zip и выберите его здесь — распаковывать не нужно.',
      ],
      en: [
        'Open chatgpt.com, click your name at the bottom left and choose “Settings”.',
        'Open “Data controls” and click “Export data” → “Confirm export”.',
        'Wait for the email from OpenAI with a link — usually within an hour. The link works for 24 hours.',
        'Download the .zip archive and choose it here — no need to unpack it.',
      ],
    },
  },
  claude: {
    link: 'https://claude.ai/settings/data-privacy-controls',
    steps: {
      ru: [
        'Откройте claude.ai в браузере: «Settings» → «Privacy».',
        'Нажмите «Export data».',
        'Дождитесь письма от Anthropic со ссылкой. Ссылка действует 24 часа.',
        'Скачайте архив .zip и выберите его здесь. Картинок и файлов Claude в архив не кладёт — придут тексты и проекты.',
      ],
      en: [
        'Open claude.ai in a browser: “Settings” → “Privacy”.',
        'Click “Export data”.',
        'Wait for the email from Anthropic with a link. The link works for 24 hours.',
        'Download the .zip archive and choose it here. Claude puts no pictures or files into it — the texts and the projects come over.',
      ],
    },
  },
  deepseek: {
    link: 'https://chat.deepseek.com',
    steps: {
      ru: [
        'Откройте chat.deepseek.com, нажмите на свой профиль внизу слева и выберите «Settings».',
        'Откройте «Data» и нажмите «Export data».',
        'Скачайте файл и выберите его здесь.',
      ],
      en: [
        'Open chat.deepseek.com, click your profile at the bottom left and choose “Settings”.',
        'Open “Data” and click “Export data”.',
        'Download the file and choose it here.',
      ],
    },
  },
  grok: {
    link: 'https://accounts.x.ai/data',
    steps: {
      ru: [
        'Откройте accounts.x.ai/data (или в Grok: «Settings» → «Data Controls»).',
        'Нажмите «Download account data».',
        'Когда архив будет готов, скачайте его и выберите здесь. Картинки, нарисованные Grok, в архив не попадают.',
      ],
      en: [
        'Open accounts.x.ai/data (or in Grok: “Settings” → “Data Controls”).',
        'Click “Download account data”.',
        'When the archive is ready, download it and choose it here. Pictures Grok drew are not in it.',
      ],
    },
  },
}
