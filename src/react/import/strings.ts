/*
  The words of the import section (#973), Russian and English: the web client and the window both
  show it, each in its own language — a locale prop, as the pairing screens do.
*/
import type { Locale } from '../../shared/locale.ts'

const STRINGS = {
  lead: [
    'Перенесите переписки из ChatGPT, Claude, DeepSeek и Grok: они станут обычными чатами на этой машине — их можно продолжить с любой моделью. Проекты придут проектами, память — заметками.',
    'Bring your chats over from ChatGPT, Claude, DeepSeek and Grok: they become ordinary chats on this machine — go on with any model. Projects come as projects, memory as notes.',
  ],
  choose: ['Выбрать архив выгрузки', 'Choose the export archive'],
  chooseHint: [
    'Файл .zip или .json, каким его отдал сервис, — распаковывать не нужно. Можно перетащить сюда.',
    'The .zip or .json file as the service gave it — no need to unpack it. You can drop it here.',
  ],
  howTo: ['Как получить выгрузку', 'How to get the export'],
  open: ['Открыть {source}', 'Open {source}'],
  uploading: ['Загружаем «{name}»…', 'Uploading “{name}”…'],
  running: ['Переносим чаты…', 'Bringing the chats over…'],
  runningOf: ['Пройдено {passed} из {total}', '{passed} of {total} done'],
  reading: ['Читаем архив…', 'Reading the archive…'],
  history: ['Импорты', 'Imports'],
  from: ['Из {source}', 'From {source}'],
  file: ['Файл «{file}»', 'File “{file}”'],
  summary: [
    'чатов: {chats} · проектов: {projects} · заметок: {notes}',
    'chats: {chats} · projects: {projects} · notes: {notes}',
  ],
  allSkipped: ['новых чатов нет — уже были: {n}', 'no new chats — already here: {n}'],
  failed: ['Не удалось', 'Failed'],
  details: ['Подробнее', 'Details'],
  chats: ['Новых чатов', 'New chats'],
  personal: ['Вне проектов', 'Outside projects'],
  skipped: ['Уже были — пришли прошлым импортом', 'Already here — came with an earlier import'],
  notes: ['Заметок памяти', 'Memory notes'],
  projects: ['Проекты', 'Projects'],
  projectChats: ['чатов: {n}', 'chats: {n}'],
  unnamed: [
    'У проекта ChatGPT нет имени в выгрузке — назовите его',
    'The ChatGPT export holds no name for this project — name it',
  ],
  name: ['Название проекта', 'Project name'],
  rename: ['Назвать', 'Name it'],
  save: ['Сохранить', 'Save'],
  openProject: ['Открыть', 'Open'],
  missing: [
    'В архиве нет картинок: {pictures}, файлов: {files} — сервис не положил их в выгрузку. Сами сообщения пришли.',
    'The archive lacks pictures: {pictures}, files: {files} — the service left them out of the export. The messages came.',
  ],
  remove: ['Удалить импорт', 'Remove the import'],
  removeTitle: ['Удалить импорт?', 'Remove the import?'],
  removeBody: [
    'Уйдут все чаты этого импорта, его заметки памяти и созданные им проекты, в которых нет других чатов.',
    'All chats of this import go, its memory notes, and the projects it made that hold no other chats.',
  ],
  memory: ['Память из старого сервиса', 'Memory from the old service'],
  memoryHint: [
    'Сервисы не кладут в выгрузку, что они о вас помнят. Спросите их сами — и перенесите ответ сюда.',
    'Services leave what they remember about you out of the export. Ask them — and bring the answer here.',
  ],
  memoryStep1: [
    'Скопируйте этот текст и отправьте его в старом сервисе — ChatGPT, Claude, Grok, DeepSeek.',
    'Copy this text and send it in the old service — ChatGPT, Claude, Grok, DeepSeek.',
  ],
  memoryStep2: ['Вставьте сюда его ответ — список.', 'Paste its answer here — the list.'],
  memoryAnswer: ['Ответ старого сервиса', 'The old service’s answer'],
  memoryAdd: ['Добавить в память', 'Add to memory'],
  memoryAdded: ['Добавлено заметок: {n}', 'Notes added: {n}'],
  loadFailed: ['Не удалось узнать об импортах', 'Could not read the imports'],
  retry: ['Повторить', 'Try again'],
} satisfies Record<string, [string, string]>

export type ImportWord = keyof typeof STRINGS

export function tr(locale: Locale) {
  const at = locale === 'en' ? 1 : 0
  return (key: ImportWord, vars: Record<string, string | number> = {}): string =>
    STRINGS[key][at].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`))
}
