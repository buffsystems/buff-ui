import { defineStrings } from '../i18n.ts'

/** The person's connections (#972), in the web client's words. */
export const S = defineStrings({
  'conn.title': { ru: 'Подключения', en: 'Connections' },
  'conn.lead': {
    ru: 'Сервисы, которыми агент может пользоваться в ваших чатах: поиск, документы, трекеры.',
    en: 'The services the agent may use in your chats: search, documents, trackers.',
  },
  'conn.failed': { ru: 'Подключения недоступны', en: 'Connections are unavailable' },
  'conn.failedText': {
    ru: 'Не удалось прочитать подключения на этой машине. Если на компьютере старый Buff Code, обновите его.',
    en: 'The connections of this machine could not be read. If the computer runs an old Buff Code, update it.',
  },
  'conn.managedHint': {
    ru: 'Встроено — изменить нельзя.',
    en: 'Built in. The service runs it — it cannot be changed.',
  },
  'conn.over': { ru: 'Сверх предела', en: 'Over the limit' },
  'conn.overHint': {
    ru: 'Подключений больше, чем разрешено: те, что «сверх предела», не работают. Удалите лишние или выключите ненужные.',
    en: 'There are more connections than allowed: the ones «over the limit» do not work. Remove some, or turn off those you do not need.',
  },
  'conn.statusConnected': { ru: 'Подключено', en: 'Connected' },
  'conn.statusDisabled': { ru: 'Выключено', en: 'Off' },
  'conn.statusFailed': { ru: 'Не подключается', en: 'Does not connect' },
  'conn.statusNeedsAuth': { ru: 'Нужен вход', en: 'Needs sign-in' },
  'conn.statusPending': { ru: 'Подключается', en: 'Connecting' },
  'conn.enabled': { ru: 'Подключение включено', en: 'The connection is on' },
  'conn.enabledHint': {
    ru: 'Выключенным агент не пользуется ни в одном чате.',
    en: 'The agent uses a connection that is off in no chat.',
  },
  'conn.remove': { ru: 'Удалить', en: 'Remove' },
  'conn.removeTitle': {
    ru: 'Удалить подключение «{name}»?',
    en: 'Remove the connection «{name}»?',
  },
  'conn.removeText': {
    ru: 'Агент сразу перестанет пользоваться этим сервисом.',
    en: 'The agent stops using this service at once.',
  },
  'conn.addButton': { ru: 'Добавить подключение', en: 'Add a connection' },
  'conn.full': {
    ru: 'Добавлено максимум подключений: {max}. Удалите ненужное, чтобы добавить новое.',
    en: 'The most connections are added: {max}. Remove one you do not need to add another.',
  },
  'conn.addTitle': { ru: 'Новое подключение', en: 'A new connection' },
  'conn.editTitle': { ru: 'Подключение', en: 'Connection' },
  'conn.addLead': {
    ru: 'Удалённый сервер по адресу. Заголовок нужен, если сервис выдал ключ.',
    en: 'A remote server by its address. A header is needed when the service gave you a key.',
  },
  'conn.name': { ru: 'Имя', en: 'Name' },
  'conn.nameHint': {
    ru: 'Латинские буквы, цифры, дефис. Так агент будет называть сервис.',
    en: 'Latin letters, digits, a hyphen. The agent calls the service by it.',
  },
  'conn.url': { ru: 'Адрес', en: 'Address' },
  'conn.headerName': { ru: 'Заголовок (необязательно)', en: 'Header (optional)' },
  'conn.headerHint': { ru: 'Например, Authorization.', en: 'For example, Authorization.' },
  'conn.headerKept': {
    ru: 'Заголовок сохранён. Оставьте поля пустыми, чтобы он остался как есть.',
    en: 'A header is saved. Leave the fields empty to keep it as it is.',
  },
  'conn.headerValue': { ru: 'Значение заголовка', en: 'The header’s value' },
  'conn.dropHeader': { ru: 'Убрать сохранённый заголовок', en: 'Remove the saved header' },
  'conn.add': { ru: 'Добавить', en: 'Add' },
  'conn.errNameEmpty': { ru: 'Введите имя.', en: 'Enter a name.' },
  'conn.errNameChars': {
    ru: 'Только латинские буквы, цифры, дефис и подчёркивание, без пробелов.',
    en: 'Latin letters, digits, a hyphen and an underscore only, no spaces.',
  },
  'conn.errNameTaken': {
    ru: 'Это имя занято сервисом — выберите другое.',
    en: 'The service uses this name — pick another.',
  },
  'conn.errNameUsed': {
    ru: 'Подключение с таким именем уже есть.',
    en: 'A connection of this name exists already.',
  },
  'conn.errUrlEmpty': { ru: 'Введите адрес.', en: 'Enter the address.' },
  'conn.errUrl': {
    ru: 'Адрес начинается с https:// или http://.',
    en: 'The address starts with https:// or http://.',
  },
  'conn.errHeaderName': {
    ru: 'Имя заголовка — латинские буквы, цифры и дефис.',
    en: 'A header’s name is Latin letters, digits and a hyphen.',
  },
  'conn.errHeaderValue': { ru: 'Введите значение заголовка.', en: 'Enter the header’s value.' },
  // In a chat's details (R13-07): a connection is turned off for this chat alone.
  'conn.inChat': {
    ru: 'Подключение «{name}» в этом чате',
    en: 'The connection «{name}» in this chat',
  },
  'conn.offHere': { ru: 'Выключено в этом чате', en: 'Off in this chat' },
})
