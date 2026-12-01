import { defineStrings } from '../i18n.ts'

/** The navigation drawer. */
export const S = defineStrings({
  'sidebar.open': { ru: 'Открыть меню', en: 'Open menu' },
  'sidebar.installs': { ru: 'Установки', en: 'Installs' },
  'sidebar.sections': { ru: 'Разделы', en: 'Sections' },
  'sidebar.projects': { ru: 'Проекты и чаты', en: 'Projects and chats' },
  'sidebar.more': { ru: 'Ещё', en: 'More' },
  'sidebar.newSession': { ru: 'Новый чат', en: 'New chat' },
  'sidebar.noSessions': { ru: 'Чатов пока нет', en: 'No chats yet' },
  'sidebar.loading': { ru: 'Загрузка…', en: 'Loading…' },
  'sidebar.projectSessions': { ru: 'Все чаты проекта ({n})', en: 'All chats of the project ({n})' },
  'sidebar.recents': { ru: 'Недавние', en: 'Recent' },
  'sidebar.allSessions': { ru: 'Все чаты', en: 'All chats' },
  'sidebar.moreSessions': { ru: 'Все чаты ({n})', en: 'All chats ({n})' },
  'sidebar.toStart': { ru: '{name} — на главный экран', en: '{name} — to the start screen' },
  'sidebar.notifications': { ru: 'Уведомления', en: 'Notifications' },
  'sidebar.notificationsUnread': {
    ru: 'Уведомления, непрочитанных: {n}',
    en: 'Notifications, unread: {n}',
  },
  'sidebar.settings': { ru: 'Настройки', en: 'Settings' },
  'sidebar.addInstall': { ru: 'Добавить установку', en: 'Add an install' },
})
