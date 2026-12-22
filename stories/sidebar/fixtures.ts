// What the one sidebar's stories show (#1066): the same projects and chats for the web, the
// window and the phone, so the three can be laid side by side. Fixtures only.
import {
  changedWords,
  type ChatState,
  type SidebarChat,
  type SidebarItem,
} from '../../src/shared/sidebar/menu.ts'

export const NOW = new Date(2026, 11, 2, 15, 0).getTime()
const H = 3_600_000
const D = 24 * H

export interface DemoProject {
  id: string
  name: string
}

export const PROJECTS: DemoProject[] = [
  { id: 'site', name: 'Сайт кофейни' },
  { id: 'report', name: 'Квартальный отчёт' },
  { id: 'diploma', name: 'Диплом' },
]

const chat = (
  id: string,
  title: string,
  ago: number,
  more: Partial<SidebarChat> = {},
): SidebarChat => ({ id, title, changedAt: NOW - ago, ...more })

export const CHATS: SidebarChat[] = [
  chat('c1', 'Меню на осень', 2 * 60_000, {
    state: 'running',
    project: 'site',
    backgroundTasks: 2,
  }),
  chat('c2', 'Переезд на новый хостинг', 3 * H, { state: 'waiting', project: 'site' }),
  chat('c3', 'Настроить почту домена', 2 * D, { state: 'done', project: 'site' }),
  chat('c4', 'Сводная таблица за квартал', 5 * H, {
    state: 'background',
    project: 'report',
    backgroundTasks: 1,
  }),
  chat('c5', 'План переезда на новую версию', 9 * D, { state: 'done', pinned: true }),
  chat('c6', 'Утренний разбор почты', 6 * H, { state: 'done', scheduled: true }),
  chat('c7', 'Курс валют по пятницам', 1 * D, { state: 'done', scheduled: true }),
  chat('c8', 'Логотип для кофейни', 40 * 60_000, { state: 'unread' }),
  chat('c9', 'Парсер выписки из банка в CSV', 1 * D + 2 * H, { state: 'waiting' }),
  chat('c10', 'Письмо арендодателю', 1 * D + 5 * H, { state: 'done' }),
  chat('c11', 'Идеи названия', 4 * D, { state: 'done' }),
  chat('c12', 'Разбор логов', 20 * D, { state: 'done' }),
  ...RUNS(),
]

/**
 * #1100: the runs of automations — each a chat that remembers its automation, so the sidebar folds
 * them into one row per automation. «Сводка новостей конкурентов» was deleted: its runs keep their group.
 */
function RUNS(): SidebarChat[] {
  const nine = new Date(2026, 11, 2, 9, 0).getTime()
  const run = (automation: string, title: string, at: number, more: Partial<SidebarChat> = {}) =>
    chat(`${automation}-${at}`, title, at, { run: { automation, title }, ...more })
  const daily = (n: number) => NOW - nine + n * D
  return [
    run('mail', 'Утренний разбор почты', daily(0), { state: 'unread' }),
    run('mail', 'Утренний разбор почты', daily(1), { state: 'done' }),
    run('mail', 'Утренний разбор почты', daily(2), { state: 'error' }),
    run('mail', 'Утренний разбор почты', daily(3), { state: 'done' }),
    run('mail', 'Утренний разбор почты', daily(4), { state: 'done' }),
    run('orders', 'Проверка заказов на сайте', 20 * 60_000, { state: 'running', project: 'site' }),
    run('orders', 'Проверка заказов на сайте', 80 * 60_000, { state: 'done', project: 'site' }),
    run('orders', 'Проверка заказов на сайте', 140 * 60_000, { state: 'done', project: 'site' }),
    run('rivals', 'Сводка новостей конкурентов', 7 * D, { state: 'done' }),
    run('rivals', 'Сводка новостей конкурентов', 14 * D, { state: 'done' }),
  ]
}

/** What the automations' own list says of a group's automation: paused, or gone. */
export const AUTOMATION_NOTES: Record<string, 'paused' | 'deleted'> = { rivals: 'deleted' }

/** «Запланированные» — the automations to come, each with its schedule under its name. */
export const SCHEDULES: Record<string, string> = {
  c6: 'Ежедневно в 09:00',
  c7: 'По пятницам в 18:00',
}

export const ITEM_WORDS: Record<SidebarItem, string> = {
  search: 'Поиск',
  automations: 'Автоматизации',
  workflows: 'Сценарии',
  results: 'Результаты',
  files: 'Файлы',
  phone: 'Телефон',
  settings: 'Настройки',
  newChat: 'Новый чат',
}

/** The quick keys beside an item, where it has them. */
export const ITEM_KEYS: Partial<Record<SidebarItem, string[]>> = {
  search: ['Ctrl', 'K'],
  automations: ['Ctrl', '⇧', 'A'],
  workflows: ['Ctrl', '⇧', 'W'],
  results: ['Ctrl', '⇧', 'R'],
  files: ['Ctrl', '⇧', 'F'],
  phone: ['Ctrl', '⇧', 'P'],
  settings: ['Ctrl', ','],
  newChat: ['Ctrl', '⇧', 'O'],
}

export const STATE_WORDS: Record<ChatState, string> = {
  running: 'Работает',
  waiting: 'Ждёт вашего ответа',
  background: 'Ждёт фоновую задачу',
  unread: 'Готово, не прочитано',
  done: 'Готово',
  error: 'Ошибка',
}

export const DAY_WORDS = {
  today: 'Сегодня',
  yesterday: 'Вчера',
  week: 'На этой неделе',
  earlier: 'Раньше',
} as const

export const WORDS = {
  brand: 'Buff Code',
  newChatHint: 'Новый чат',
  collapse: 'Свернуть меню',
  expand: 'Развернуть меню',
  menu: 'Меню',
  view: 'Вид чатов',
  projects: 'Проекты',
  recents: 'Недавние',
  chats: 'Чаты',
  pinned: 'Закреплённые',
  scheduled: 'Запланированные',
  newProject: 'Новый проект',
  newInProject: 'Новый чат в проекте',
  projectActions: 'Действия с проектом',
  chatActions: 'Действия с чатом',
  details: 'Подробнее',
  remove: 'Удалить',
  more: 'Показать ещё',
  usage: '5 часов',
  account: 'chat966a',
  pairing: 'MacBook Pro',
  pairingCloud: 'Облако Buff',
  online: 'На связи',
  connecting: 'Подключается…',
  offline: 'Нет связи',
  toSettings: 'Настройки аккаунта',
  switchPairing: 'Сменить компьютер',
  paused: 'на паузе',
  deleted: 'удалена',
  runsOf: 'Запуски',
  allRuns: 'Все запуски',
} as const

/** «Запусков: 5» — the count the phone's words say too. */
export const runsWords = (n: number): string => `Запусков: ${n}`

/** When a chat changed, in the words every client uses. */
export const timeWords = (at: number): string => changedWords(at, NOW, 'ru')
