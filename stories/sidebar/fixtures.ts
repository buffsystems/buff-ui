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
  chat('c1', 'Меню на осень', 2 * 60_000, { state: 'running', project: 'site' }),
  chat('c2', 'Переезд на новый хостинг', 3 * H, { state: 'waiting', project: 'site' }),
  chat('c3', 'Настроить почту домена', 2 * D, { state: 'done', project: 'site' }),
  chat('c4', 'Сводная таблица за квартал', 5 * H, { state: 'unread', project: 'report' }),
  chat('c5', 'План переезда на новую версию', 9 * D, { state: 'done', pinned: true }),
  chat('c6', 'Утренний разбор почты', 6 * H, { state: 'error', scheduled: true }),
  chat('c7', 'Курс валют по пятницам', 1 * D, { state: 'done', scheduled: true }),
  chat('c8', 'Логотип для кофейни', 40 * 60_000, { state: 'unread' }),
  chat('c9', 'Парсер выписки из банка в CSV', 1 * D + 2 * H, { state: 'waiting' }),
  chat('c10', 'Письмо арендодателю', 1 * D + 5 * H, { state: 'done' }),
  chat('c11', 'Идеи названия', 4 * D, { state: 'done' }),
  chat('c12', 'Разбор логов', 20 * D, { state: 'done' }),
]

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
} as const

/** When a chat changed, in the words every client uses. */
export const timeWords = (at: number): string => changedWords(at, NOW, 'ru')
