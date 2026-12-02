import { defineStrings } from '../i18n.ts'

/** «Результаты» and the computer's settings (#1066): the pages the one menu leads to. */
export const S = defineStrings({
  'results.lead': {
    ru: 'Файлы, которые агент передал вам в чатах, — новые сверху.',
    en: 'Files the agent handed over to you in chats, newest first.',
  },
  'results.failed': { ru: 'Не удалось загрузить результаты.', en: 'Could not load the results.' },
  'results.empty': {
    ru: 'Здесь появятся файлы, которые агент передаст вам: картинки, документы, отчёты.',
    en: 'Files the agent hands over to you will appear here: pictures, documents, reports.',
  },
  'results.gone': { ru: 'Файл удалён', en: 'File deleted' },
  'results.from': { ru: 'Из чата «{title}»', en: 'From “{title}”' },
  'results.more': { ru: 'Показать ещё', en: 'Show more' },
  'results.files': { ru: 'Файлы', en: 'Files' },
  'results.filesEmpty': { ru: 'Файлов пока нет', en: 'No files yet' },
  'machine.computer': { ru: 'Компьютер', en: 'Computer' },
  'machine.cloud': { ru: 'Облако', en: 'Cloud' },
  'machine.app': { ru: 'Приложение', en: 'App' },
  'machine.appRow': { ru: 'Настройки приложения', en: 'App settings' },
  'machine.appHint': {
    ru: 'Язык, тема, уведомления, установки',
    en: 'Language, theme, notifications, installs',
  },
})
