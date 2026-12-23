/*
  The words of «Помочь улучшить модель» (#1237), Russian and English, one set for the window, the
  web and the phone. The promise is worded by the owner's decision of 2026-12-22: not «we have no
  access», but what is done with a chat that was handed over.
*/
import type { Locale } from './locale.ts'
import { pluralForm } from './chat/plural.ts'

const WORDS = {
  action: ['Помочь улучшить модель', 'Help improve the model'],

  offerTitle: ['Поможете улучшить нашу модель?', 'Will you help improve our model?'],
  offerLead: [
    'Поделитесь прошлыми чатами: на них модель научится лучше рассуждать и работать с инструментами. Какие чаты отправить, решаете вы.',
    'Share your past chats: they teach the model to reason better and to work with tools. You decide which chats to send.',
  ],
  pointConsent: [
    'Без вашего согласия мы не используем чаты для обучения.',
    'We don’t use chats for training without your consent.',
  ],
  pointPeople: [
    'Отправленные чаты обрабатывает программа, люди их не читают.',
    'The chats you send are processed by a program; people don’t read them.',
  ],
  pointWhole: [
    'Чаты уходят целиком, с вложениями. Перед обучением личные данные и ключи скрываются автоматически.',
    'Chats are sent whole, with attachments. Personal data and keys are masked automatically before training.',
  ],
  share: ['Поделиться', 'Share'],
  later: ['Спросить позже', 'Ask me later'],
  decline: ['Не буду делиться', 'I won’t share'],

  thanksTitle: ['Спасибо, что пользуетесь Buff', 'Thank you for using Buff'],
  thanksText: [
    'Мы уважаем ваш выбор и рады, что вы с нами. Если передумаете, решение можно изменить в настройках.',
    'We respect your choice and are glad to have you with us. If you change your mind, you can change this in the settings.',
  ],
  thanksOk: ['Продолжить', 'Continue'],

  pickTitle: ['Какие чаты отправить', 'Which chats to send'],
  pickLead: [
    'Снимите отметку с чатов, которыми не хотите делиться.',
    'Untick the chats you don’t want to share.',
  ],
  pickAll: ['Все чаты', 'All chats'],
  noProject: ['Вне проектов', 'Outside projects'],
  changed: ['Изменился после отправки', 'Changed since sent'],
  partOf: ['{picked} из {total}', '{picked} of {total}'],
  nothing: ['Новых чатов для отправки нет', 'There are no new chats to send'],
  cancel: ['Отмена', 'Cancel'],

  oneTitle: ['Отправить этот чат?', 'Send this chat?'],
  oneLead: [
    'На нём модель научится лучше рассуждать и работать с инструментами.',
    'It teaches the model to reason better and to work with tools.',
  ],
  oneSend: ['Отправить чат', 'Send the chat'],
  oneAlready: [
    'Этот чат уже отправлен или ждёт отправки',
    'This chat has already been sent or is waiting to be sent',
  ],

  ask: ['Предлагать поделиться чатами', 'Offer to share chats'],
  closed: [
    'Сейчас чаты с этого компьютера не принимаются',
    'Chats from this computer are not being accepted right now',
  ],
  sendChats: ['Отправить чаты', 'Send chats'],
  pick: ['Выбрать', 'Choose'],
  pickHint: [
    'Уже отправленные без изменений второй раз не уйдут',
    'Chats already sent and unchanged are not sent again',
  ],
  sentChats: ['Отправленные чаты', 'Chats you sent'],
  sentCount: ['Всего: {count}', 'Total: {count}'],
  sentOn: ['Отправлен {when}', 'Sent {when}'],
  sending: ['Отправляется…', 'Sending…'],
  waiting: ['Не отправлен, повторим {when}', 'Not sent, next try {when}'],
  remove: ['Удалить', 'Delete'],
  removeAll: ['Удалить всё', 'Delete all'],
  removeAllTitle: ['Удалить все отправленные чаты?', 'Delete all the chats you sent?'],
  removeAllText: [
    'Мы сотрём их у себя, ваши чаты останутся на месте. Если модель уже обучилась на них, из неё эти данные не убрать.',
    'We will erase our copies; your own chats stay where they are. If the model has already been trained on them, that cannot be undone.',
  ],
  noAccount: [
    'Вы не вошли в аккаунт, поэтому удалить отправленное можно только с компьютера, откуда вы его отправили.',
    'You are not signed in, so what you sent can only be deleted from the computer that sent it.',
  ],
} as const satisfies Record<string, readonly [ru: string, en: string]>

export type ImproveWord = keyof typeof WORDS

export interface ImproveWords {
  (key: ImproveWord, params?: Record<string, string | number>): string
  /** «Отправить 47 чатов». */
  send: (count: number) => string
  /** «Раз в 50 новых чатов»: how often the offer comes back; the server sets the number. */
  every: (count: number) => string
}

const CHATS = { one: 'чат', few: 'чата', many: 'чатов', other: 'чата' }
const NEW_CHATS = { one: 'новый чат', few: 'новых чата', many: 'новых чатов', other: 'новых чата' }

export function improveWords(locale: Locale): ImproveWords {
  const say = (key: ImproveWord, params: Record<string, string | number> = {}) =>
    WORDS[key][locale === 'en' ? 1 : 0].replace(/\{(\w+)\}/g, (_, name: string) =>
      String(params[name] ?? ''),
    )
  const send = (count: number) =>
    locale === 'en'
      ? `Send ${count} ${count === 1 ? 'chat' : 'chats'}`
      : `Отправить ${count} ${CHATS[pluralForm(count, locale)]}`
  const every = (count: number) =>
    locale === 'en'
      ? `Once every ${count} new ${count === 1 ? 'chat' : 'chats'}`
      : `Раз в ${count} ${NEW_CHATS[pluralForm(count, locale)]}`
  return Object.assign(say, { send, every })
}
