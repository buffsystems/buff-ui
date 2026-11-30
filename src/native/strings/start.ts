import { defineStrings } from '../i18n.ts'

/** The start screen (#994): the composer the app opens on, and its sheets. */
export const S = defineStrings({
  'start.greeting': { ru: 'Чем займёмся?', en: 'What shall we do?' },
  'start.lead': {
    ru: 'Агент ищет в интернете, пишет код, разбирает файлы — и доводит задачу до конца.',
    en: 'The agent searches the web, writes code, works through files — and sees the task through.',
  },
  'start.placeholder': { ru: 'Спросите или поручите…', en: 'Ask or hand over a task…' },
  'start.menu': { ru: 'Меню', en: 'Menu' },
  'start.signIn': { ru: 'Войти', en: 'Sign in' },
  'start.newChat': { ru: 'Новый чат', en: 'New chat' },
  'start.usage': { ru: 'Лимит использован на {percent}%', en: '{percent}% of the limit used' },
  'start.computers': { ru: 'Ваши компьютеры', en: 'Your computers' },
  'start.connect': { ru: 'Подключить', en: 'Connect' },
  'start.connectTitle': { ru: 'Подключить свой компьютер', en: 'Connect your computer' },
  'start.connectText': {
    ru: 'Buff Code на вашем компьютере — по QR-коду, без аккаунта',
    en: 'Buff Code on your computer — by a QR code, no account needed',
  },
  'start.chats': { ru: 'Чаты', en: 'Chats' },
  'start.buffChats': { ru: 'Чаты с Buff', en: 'Chats with Buff' },
  'start.buffChatsText': {
    ru: 'С аккаунтом агент на связи всегда — даже когда компьютер выключен, а чаты видны на телефоне, в браузере и на компьютере.',
    en: 'With an account the agent is there any time — even with the computer off — and the chats are on the phone, in the browser and on the computer.',
  },
  'start.waiting': { ru: 'ждёт решения: {n}', en: 'waiting for you: {n}' },
  'start.connectComputer': { ru: 'Подключить компьютер', en: 'Connect a computer' },
  'start.connectHelp': {
    ru: 'Что значит подключить компьютер',
    en: 'What connecting a computer means',
  },
  'start.offlineName': { ru: '{name} · не в сети', en: '{name} · offline' },
  'start.offline': {
    ru: '{name} не в сети — сообщение не отправлено, текст остался в поле.',
    en: '{name} is offline — the message was not sent; the text is still in the box.',
  },
  'start.buffWaking': {
    ru: 'Buff готовится к работе — сообщение уйдёт, как только он будет готов.',
    en: 'Buff is getting ready — the message goes as soon as it is.',
  },
  'start.cancel': { ru: 'Отменить', en: 'Cancel' },
  'start.understood': { ru: 'Понятно', en: 'Got it' },
  'start.account': { ru: 'Ваш аккаунт', en: 'Your account' },
  'start.computersHeading': { ru: 'Компьютеры', en: 'Computers' },
  'start.demo': { ru: 'Посмотреть демо', en: 'Try the demo' },
  'start.connections': { ru: 'Ваши подключения', en: 'Your connections' },
  'start.noAccountNeeded': { ru: 'без аккаунта', en: 'no account needed' },
  'start.attention': { ru: 'Ждёт вашего решения', en: 'Waiting for you' },
  'start.to': { ru: 'Кому: {name}', en: 'To: {name}' },
  'start.buff': { ru: 'Buff', en: 'Buff' },
  'start.ideaPlan': { ru: 'Составить план', en: 'Make a plan' },
  'start.ideaPlanText': { ru: 'Составь план: ', en: 'Make a plan: ' },
  'start.ideaCompare': { ru: 'Найти и сравнить', en: 'Find and compare' },
  'start.ideaCompareText': { ru: 'Найди и сравни: ', en: 'Find and compare: ' },
  'start.ideaWrite': { ru: 'Написать текст', en: 'Write a text' },
  'start.ideaWriteText': { ru: 'Напиши текст: ', en: 'Write a text: ' },
  'start.ideaScript': { ru: 'Сделать скрипт', en: 'Make a script' },
  'start.ideaScriptText': { ru: 'Сделай скрипт, который ', en: 'Make a script that ' },
  // «Куда отправить?» — a send to Buff with no account.
  'start.sendTitle': {
    ru: 'Чтобы написать Buff, нужен аккаунт',
    en: 'Writing to Buff needs an account',
  },
  'start.sendText': {
    ru: 'С аккаунтом чат будет на телефоне, в браузере и на компьютере. Текст сохранится: после входа он будет в поле, а если подписка уже есть — уйдёт сам.',
    en: 'With an account the chat is on the phone, in the browser and on the computer. Your text is kept: after you sign in it is in the box, and with a subscription it goes by itself.',
  },
  'start.register': { ru: 'Создать аккаунт', en: 'Create an account' },
  'start.sendTo': { ru: 'Отправить на {name} — без аккаунта', en: 'Send to {name} — no account' },
  'start.or': { ru: 'или', en: 'or' },
  // «Кому отправить» — the target chip's sheet.
  'start.targetTitle': { ru: 'Кому отправить', en: 'Send to' },
  'start.targetBuff': {
    ru: 'Агент на связи всегда, с любого устройства',
    en: 'The agent is there any time, from any device',
  },
  'start.targetBuffNoAccount': { ru: 'нужен аккаунт', en: 'needs an account' },
  'start.targetComputer': {
    ru: 'Buff Code на вашем компьютере · без аккаунта',
    en: 'Buff Code on your computer · no account',
  },
  'start.targetComputerShort': {
    ru: 'Buff Code на вашем компьютере',
    en: 'Buff Code on your computer',
  },
  'start.connectMore': { ru: 'Подключить ещё компьютер', en: 'Connect another computer' },
  // A send to Buff with no subscription, in a store build (#994): no prices, no word of where.
  'start.subTitle': { ru: 'Нужна подписка Buff', en: 'A Buff subscription is needed' },
  'start.subText': {
    ru: 'Подписка даёт агента Buff на всех ваших устройствах сразу: все модели, общий лимит на 5 часов и на неделю. У вашего аккаунта пока нет подписки.',
    en: 'A subscription gives you the Buff agent on all your devices at once: every model, one limit for 5 hours and for a week. Your account has no subscription yet.',
  },
  'start.limit5h': { ru: 'Лимит на 5 часов исчерпан', en: 'The 5-hour limit is used up' },
  'start.limitWeek': { ru: 'Лимит на неделю исчерпан', en: 'The weekly limit is used up' },
  'start.writeTo': { ru: 'Написать на {name}', en: 'Write to {name}' },
  'start.limitText': {
    ru: 'Buff снова примет задачи {when}. Задача, которая уже идёт, доработает до конца.',
    en: 'Buff takes tasks again {when}. Your task in progress will finish.',
  },
  'start.limitPlaceholder': { ru: 'Buff примет задачи {when}', en: 'Buff takes tasks {when}' },
})
