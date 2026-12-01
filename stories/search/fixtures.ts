// What the search stories show (#1032): a person's chats, projects and message matches, ru/en.
import type {
  SearchAction,
  SearchChat,
  SearchHit,
  SearchProject,
} from '../../src/shared/search/index.ts'
import type { Locale } from '../../src/shared/locale.ts'

/** The stories' «now»: rows say «Сегодня», «Вчера», a day, a day with its year. */
export const NOW = new Date(2026, 10, 30, 15, 0).getTime()
const day = 86_400_000
const ago = (days: number) => NOW - days * day - 3_600_000

const pick = <T>(locale: Locale, ru: T, en: T): T => (locale === 'ru' ? ru : en)

export function fixtures(locale: Locale): {
  chats: SearchChat[]
  projects: SearchProject[]
  actions: SearchAction[]
  hits: SearchHit[]
  query: string
} {
  const cafe = pick(locale, 'Кафе «Причал»', 'Harbour café')
  const trip = pick(locale, 'Поездка в Казань', 'Trip to Lisbon')
  const shop = pick(locale, 'Интернет-магазин', 'Online shop')
  const chat = (
    id: string,
    ru: string,
    en: string,
    days: number,
    project?: string,
  ): SearchChat => ({
    id,
    title: pick(locale, ru, en),
    updated: ago(days),
    ...(project ? { projectId: project, project } : {}),
  })
  return {
    query: pick(locale, 'меню', 'menu'),
    chats: [
      chat('c1', 'Меню на осень', 'Menu for the autumn', 0, cafe),
      chat('c2', 'Письмо поставщику кофе', 'A letter to the coffee supplier', 0, cafe),
      chat('c3', 'Маршрут на три дня', 'A three-day route', 1, trip),
      chat(
        'c4',
        'Как посчитать себестоимость блюда',
        'How to work out what a dish costs to make',
        2,
      ),
      chat(
        'c5',
        'Новое меню: десерты и сезонные напитки',
        'New menu: desserts and seasonal drinks',
        4,
        cafe,
      ),
      chat('c6', 'Таблица расходов за ноябрь', 'November expenses table', 9),
      chat(
        'c7',
        'Каталог товаров: структура и фильтры',
        'Product catalogue: structure and filters',
        18,
        shop,
      ),
      chat('c8', '', '', 40),
      chat(
        'c9',
        'Очень длинное название чата про детское меню, аллергены, порции и подачу, которое не помещается в строку',
        'A very long chat title about the kids menu, allergens, portions and serving that does not fit one line',
        400,
        cafe,
      ),
      chat('c10', 'Список покупок', 'Shopping list', 420),
    ],
    projects: [
      { id: 'p1', name: cafe },
      { id: 'p2', name: trip },
      { id: 'p3', name: shop },
      { id: 'p4', name: pick(locale, 'Меню и рецепты', 'Menus and recipes') },
    ],
    actions: [
      { id: 'newChat', label: pick(locale, 'Новый чат', 'New chat'), lead: true },
      {
        id: 'settings',
        label: pick(locale, 'Настройки', 'Settings'),
        keywords: pick(locale, ['Тема оформления', 'Язык'], ['Theme', 'Language']),
      },
    ],
    hits: [
      {
        chat: 'c2',
        message: 'm1',
        title: pick(locale, 'Письмо поставщику кофе', 'A letter to the coffee supplier'),
        projectId: 'p1',
        project: cafe,
        role: 'assistant',
        time: ago(0),
        before: pick(
          locale,
          '…поэтому предлагаю поставку к пятнице: новое ',
          '…so I suggest the delivery by Friday: the new ',
        ),
        match: pick(locale, 'меню', 'menu'),
        after: pick(
          locale,
          ' запускается с первого декабря, и зерно должно быть на месте заранее, чтобы бариста успели настроить помол…',
          ' starts on the first of December, and the beans must be there in advance for the baristas to set the grind…',
        ),
        more: 3,
      },
      {
        chat: 'c6',
        message: 'm2',
        title: pick(locale, 'Таблица расходов за ноябрь', 'November expenses table'),
        role: 'user',
        time: ago(9),
        before: pick(locale, 'добавь строку «печать ', 'add a row “printing the '),
        match: pick(locale, 'меню', 'menu'),
        after: pick(locale, '» и пересчитай итог', '” and recalculate the total'),
        more: 0,
      },
      {
        chat: 'c3',
        message: 'm3',
        title: pick(locale, 'Маршрут на три дня', 'A three-day route'),
        projectId: 'p2',
        project: trip,
        role: 'assistant',
        time: ago(1),
        before: pick(
          locale,
          '…во второй день — ужин с дегустационным ',
          '…on day two — a dinner with a tasting ',
        ),
        match: pick(locale, 'меню', 'menu'),
        after: pick(locale, ' в старом городе.', ' in the old town.'),
        more: 1,
      },
    ],
  }
}
