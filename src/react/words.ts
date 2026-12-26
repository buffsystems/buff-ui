/*
  The package's own words (#713): the defaults of labels an app may leave out. Each component
  reads them in the locale of the nearest LocaleProvider (Russian without one).
*/
import type { Locale } from '../shared/locale.ts'
import { useLocale } from './locale.tsx'

const WORDS = {
  ru: {
    close: 'Закрыть',
    back: 'Назад',
    closeTab: 'Закрыть вкладку',
    copy: 'Копировать',
    copied: 'Скопировано',
    remove: 'Убрать',
    confirm: 'Подтвердить',
    cancel: 'Отмена',
    nothingFound: 'Ничего не найдено',
    loading: 'Загрузка…',
    showOptions: 'Показать варианты',
    scrollTable: 'Прокрутить таблицу вправо',
    theme: 'Переключить тему',
    themeLight: 'Светлая',
    themeDark: 'Тёмная',
    themeSystem: 'Как в системе',
    language: 'Язык',
    languageSystem: 'Как в системе',
    showPassword: 'Показать пароль',
    hidePassword: 'Скрыть пароль',
    codeDigit: 'Цифра {n} из {of}',
    wrapLines: 'Переносить строки',
    table: 'Таблица',
    code: 'Код',
    showMore: 'Показать полностью',
    showLess: 'Свернуть',
    pluginPreparing: 'Готовлю визуализацию…',
    pluginWriting: 'Дописываю визуализацию…',
    pluginFailed: 'Плагин «{name}» не смог показать этот блок — ниже его текст',
    download: 'Скачать',
    expandIntoMessage: 'Развернуть в сообщение',
    fileNotShown: 'этот файл здесь не показать',
  },
  en: {
    close: 'Close',
    back: 'Back',
    closeTab: 'Close tab',
    copy: 'Copy',
    copied: 'Copied',
    remove: 'Remove',
    confirm: 'Confirm',
    cancel: 'Cancel',
    nothingFound: 'Nothing found',
    loading: 'Loading…',
    showOptions: 'Show options',
    scrollTable: 'Scroll the table right',
    theme: 'Switch theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    language: 'Language',
    languageSystem: 'System language',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    codeDigit: 'Digit {n} of {of}',
    wrapLines: 'Wrap lines',
    table: 'Table',
    code: 'Code',
    showMore: 'Show more',
    showLess: 'Show less',
    pluginPreparing: 'Preparing the visual…',
    pluginWriting: 'Still writing the visual…',
    pluginFailed: 'The plugin “{name}” could not show this block — its text is below',
    download: 'Download',
    expandIntoMessage: 'Expand into message',
    fileNotShown: 'this file cannot be shown here',
  },
} satisfies Record<Locale, Record<string, string>>

export type Words = (typeof WORDS)['ru']

export function wordsFor(locale: Locale): Words {
  return WORDS[locale]
}

export function useWords(): Words {
  return wordsFor(useLocale())
}
