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
  'conn.editTitle': { ru: 'Подключение', en: 'Connection' },
  'conn.name': { ru: 'Имя', en: 'Name' },
  'conn.nameHint': {
    ru: 'Латинские буквы, цифры, дефис. Так агент будет называть сервис.',
    en: 'Latin letters, digits, a hyphen. The agent calls the service by it.',
  },
  'conn.url': { ru: 'Адрес', en: 'Address' },
  // #1185: the form shows the connection's real fields; saved values are never shown.
  'conn.empty': { ru: 'Подключений пока нет', en: 'No connections yet' },
  'conn.emptyText': {
    ru: 'Подключение добавляется в Buff Code на компьютере или в веб-версии. Здесь его можно настроить, выключить и удалить.',
    en: 'A connection is added in Buff Code on the computer or in the web version. Here it can be set up, switched off and removed.',
  },
  'conn.outdatedHint': {
    ru: 'Обновите Buff Code на компьютере, чтобы изменить это подключение.',
    en: 'Update Buff Code on the computer to change this connection.',
  },
  'conn.unreadableHint': {
    ru: 'Запись в файле настроек не читается — исправьте её на компьютере.',
    en: 'Its record in the settings file cannot be read — fix it on the computer.',
  },
  'conn.headers': { ru: 'Заголовки', en: 'Headers' },
  'conn.headersHint': {
    ru: 'Например, Authorization. Сохранённые значения не показываются: оставьте поле пустым, чтобы не менять.',
    en: 'For example, Authorization. Saved values are not shown: leave a field empty to keep its value.',
  },
  'conn.headerAdd': { ru: 'Добавить заголовок', en: 'Add a header' },
  'conn.headerDrop': { ru: 'Убрать заголовок {name}', en: 'Remove the header {name}' },
  'conn.headerNameAt': { ru: 'Заголовок {n}: имя', en: 'Header {n}: name' },
  'conn.headerValueAt': { ru: 'Заголовок {n}: значение', en: 'Header {n}: value' },
  'conn.command': { ru: 'Команда', en: 'Command' },
  'conn.commandHint': {
    ru: 'Программа и её аргументы — по одному в строке.',
    en: 'The program and its arguments, one per line.',
  },
  'conn.cwd': { ru: 'Рабочая папка', en: 'Working folder' },
  'conn.cwdHint': {
    ru: 'Необязательно: откуда запускать команду.',
    en: 'Optional: where the command is started from.',
  },
  'conn.env': { ru: 'Переменные окружения', en: 'Environment variables' },
  'conn.envHint': {
    ru: 'Сохранённые значения не показываются: оставьте поле пустым, чтобы не менять.',
    en: 'Saved values are not shown: leave a field empty to keep its value.',
  },
  'conn.envAdd': { ru: 'Добавить переменную', en: 'Add a variable' },
  'conn.envDrop': { ru: 'Убрать переменную {name}', en: 'Remove the variable {name}' },
  'conn.envNameAt': { ru: 'Переменная {n}: имя', en: 'Variable {n}: name' },
  'conn.envValueAt': { ru: 'Переменная {n}: значение', en: 'Variable {n}: value' },
  'conn.pairNew': { ru: 'Новое значение: {name}', en: 'A new value: {name}' },
  'conn.pairKept': { ru: 'Значение сохранено', en: 'The value is saved' },
  'conn.pairName': { ru: 'Имя', en: 'Name' },
  'conn.pairValue': { ru: 'Значение', en: 'Value' },
  'conn.errCommandEmpty': { ru: 'Введите команду.', en: 'Enter the command.' },
  'conn.errEnvName': {
    ru: 'Имя переменной — латинские буквы, цифры и подчёркивание.',
    en: 'A variable’s name is Latin letters, digits and underscores.',
  },
  'conn.errEnvValue': { ru: 'Введите значение переменной.', en: 'Enter the variable’s value.' },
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
