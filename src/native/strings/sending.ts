import { defineStrings } from '../i18n.ts'

/** A new chat on its way to the machine (#1218): what is done, what goes on now, what is left. */
export const S = defineStrings({
  'sending.title': { ru: 'Отправляем сообщение', en: 'Sending the message' },
  'sending.elapsed': { ru: 'Прошло {time}', en: '{time} elapsed' },
  'sending.filesNow': { ru: 'Загружаем вложения на {name}', en: 'Uploading attachments to {name}' },
  'sending.filesDone': { ru: 'Вложения загружены', en: 'Attachments uploaded' },
  'sending.filesCount': { ru: '{n} из {total}', en: '{n} of {total}' },
  'sending.wakingNow': { ru: '{name} готовится к работе', en: '{name} is getting ready' },
  'sending.wakingHint': {
    ru: 'Сообщение отправится само',
    en: 'The message goes by itself',
  },
  'sending.chatNow': { ru: 'Создаём чат на {name}', en: 'Creating the chat on {name}' },
  'sending.chatLater': { ru: 'Создание чата', en: 'Creating the chat' },
})
