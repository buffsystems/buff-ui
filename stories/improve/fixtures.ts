import type { ImproveChat, ImproveSentChat } from '../../src/shared/improve-model.ts'

type Lang = 'ru' | 'en'
const say = (lang: Lang, ru: string, en: string) => (lang === 'en' ? en : ru)

export const improveChats = (lang: Lang): ImproveChat[] => {
  const row = (
    id: string,
    project: string | undefined,
    ru: string,
    en: string,
    day: number,
    changed = false,
  ): ImproveChat => ({
    id,
    title: say(lang, ru, en),
    when: say(lang, `${day} дек.`, `Dec ${day}`),
    ...(project ? { project } : {}),
    ...(changed ? { changed } : {}),
  })
  return [
    row('1', 'notes-api', 'Поиск по заметкам не находит слова с «ё»', 'Search misses accents', 22),
    row('2', 'notes-api', 'Напоминания приходят дважды', 'Reminders arrive twice', 21, true),
    row('3', 'notes-api', 'Перевести тесты на Vitest', 'Move the tests to Vitest', 19),
    row('4', 'notes-api', 'Почему падает сборка в CI', 'Why the CI build fails', 17),
    row('5', 'shop-site', 'Корзина теряет товары после входа', 'The cart is lost on sign-in', 20),
    row('6', 'shop-site', 'Ускорить главную страницу', 'Make the home page faster', 18),
    row('7', 'shop-site', 'Письмо покупателю о доставке', 'A delivery e-mail', 12),
    row('8', undefined, 'План поездки в Казань на три дня', 'Three days in Kazan', 16),
    row('9', undefined, 'Объясни договор аренды простыми словами', 'Explain my lease simply', 14),
    row('10', undefined, 'Таблица расходов за ноябрь', 'November expenses table', 3),
  ]
}

/** Two left out of the first project, the chats outside projects left out whole. */
export const partlyPicked = ['1', '3', '5', '6', '7']

export const improveSent = (lang: Lang): ImproveSentChat[] => [
  { id: '5', title: improveChats(lang)[4]!.title, state: 'sending' },
  {
    id: '6',
    title: improveChats(lang)[5]!.title,
    state: 'waiting',
    when: say(lang, 'завтра в 14:20', 'tomorrow at 2:20 PM'),
  },
  {
    id: '1',
    title: improveChats(lang)[0]!.title,
    state: 'sent',
    when: say(lang, '22 декабря', 'December 22'),
  },
  {
    id: '3',
    title: improveChats(lang)[2]!.title,
    state: 'sent',
    when: say(lang, '22 декабря', 'December 22'),
  },
]
