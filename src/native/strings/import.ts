import { defineStrings } from '../i18n.ts'

/** Import of chats from other AI services (#973). */
export const S = defineStrings({
  'import.title': { ru: 'Импорт чатов', en: 'Import chats' },
  'import.lead': {
    ru: 'Перенесите переписки из ChatGPT, Claude, DeepSeek и Grok: они станут обычными чатами на этой машине — их можно продолжить с любой моделью. Проекты придут проектами, память — заметками.',
    en: 'Bring your chats over from ChatGPT, Claude, DeepSeek and Grok: they become ordinary chats on this machine — go on with any model. Projects come as projects, memory as notes.',
  },
  'import.choose': { ru: 'Выбрать архив выгрузки', en: 'Choose the export archive' },
  'import.chooseHint': {
    ru: 'Файл .zip или .json, каким его отдал сервис, — распаковывать не нужно.',
    en: 'The .zip or .json file as the service gave it — no need to unpack it.',
  },
  'import.howTo': { ru: 'Как получить выгрузку', en: 'How to get the export' },
  'import.howToOf': { ru: 'Выгрузка {source}', en: 'The {source} export' },
  'import.openService': { ru: 'Открыть {source}', en: 'Open {source}' },
  'import.uploading': { ru: 'Загружаем «{name}»…', en: 'Uploading “{name}”…' },
  'import.running': { ru: 'Переносим чаты…', en: 'Bringing the chats over…' },
  'import.runningOf': { ru: 'Пройдено {passed} из {total}', en: '{passed} of {total} done' },
  'import.reading': { ru: 'Читаем архив…', en: 'Reading the archive…' },
  'import.history': { ru: 'Импорты', en: 'Imports' },
  'import.from': { ru: 'Из {source}', en: 'From {source}' },
  'import.unknownSource': { ru: 'Файл «{file}»', en: 'File “{file}”' },
  'import.summary': {
    ru: 'чатов: {chats} · проектов: {projects} · заметок: {notes}',
    en: 'chats: {chats} · projects: {projects} · notes: {notes}',
  },
  'import.allSkipped': {
    ru: 'новых чатов нет — уже были: {n}',
    en: 'no new chats — already here: {n}',
  },
  'import.failed': { ru: 'Не удалось', en: 'Failed' },
  'import.result': { ru: 'Что пришло', en: 'What came over' },
  'import.chats': { ru: 'Новых чатов', en: 'New chats' },
  'import.personal': { ru: 'Вне проектов', en: 'Outside projects' },
  'import.skipped': { ru: 'Уже были', en: 'Already here' },
  'import.skippedHint': {
    ru: 'Эти чаты пришли прошлым импортом — второй раз они не появятся.',
    en: 'These chats came with an earlier import — they do not appear twice.',
  },
  'import.notes': { ru: 'Заметок памяти', en: 'Memory notes' },
  'import.projects': { ru: 'Проекты', en: 'Projects' },
  'import.projectChats': { ru: 'чатов: {n}', en: 'chats: {n}' },
  'import.projectUnnamed': {
    ru: 'У проекта ChatGPT нет имени в выгрузке — назовите его.',
    en: 'The ChatGPT export holds no name for this project — name it.',
  },
  'import.rename': { ru: 'Назвать проект', en: 'Name the project' },
  'import.renameSave': { ru: 'Сохранить', en: 'Save' },
  'import.missing': {
    ru: 'В архиве нет картинок: {pictures}, файлов: {files} — сервис не положил их в выгрузку. Сами сообщения пришли.',
    en: 'The archive lacks pictures: {pictures}, files: {files} — the service left them out of the export. The messages came.',
  },
  'import.openChats': { ru: 'Открыть чаты', en: 'Open the chats' },
  'import.remove': { ru: 'Удалить импорт', en: 'Remove the import' },
  'import.removeTitle': { ru: 'Удалить импорт?', en: 'Remove the import?' },
  'import.removeBody': {
    ru: 'Уйдут все чаты этого импорта, его заметки памяти и созданные им проекты, в которых нет других чатов.',
    en: 'All chats of this import go, its memory notes, and the projects it made that hold no other chats.',
  },
  'import.memory': { ru: 'Память из старого сервиса', en: 'Memory from the old service' },
  'import.memoryHint': {
    ru: 'Сервисы не кладут в выгрузку, что они о вас помнят. Спросите их сами — и перенесите ответ сюда.',
    en: 'Services leave what they remember about you out of the export. Ask them — and bring the answer here.',
  },
  'import.memoryStep1': {
    ru: '1. Скопируйте этот текст и отправьте его в старом сервисе — ChatGPT, Claude, Grok, DeepSeek.',
    en: '1. Copy this text and send it in the old service — ChatGPT, Claude, Grok, DeepSeek.',
  },
  'import.memoryStep2': {
    ru: '2. Вставьте сюда его ответ — список.',
    en: '2. Paste its answer here — the list.',
  },
  'import.memoryCopy': { ru: 'Скопировать', en: 'Copy' },
  'import.memoryCopied': { ru: 'Скопировано', en: 'Copied' },
  'import.memoryAnswer': { ru: 'Ответ старого сервиса', en: 'The old service’s answer' },
  'import.memoryAdd': { ru: 'Добавить в память', en: 'Add to memory' },
  'import.memoryAdded': { ru: 'Добавлено заметок: {n}', en: 'Notes added: {n}' },
  'import.loadFailed': { ru: 'Не удалось узнать об импортах', en: 'Could not read the imports' },
  'import.retry': { ru: 'Повторить', en: 'Try again' },
})
