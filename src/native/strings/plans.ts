import { defineStrings } from '../i18n.ts'

/**
 * Buff's plans with their prices (#994) — shown only where the app was not installed from App
 * Store or Google Play (RuStore, the site's APK): the stores take no subscription bought outside
 * them. The app's no-purchases check (#628) lets this file and the plans sheet through for that.
 */
export const S = defineStrings({
  'plans.title': { ru: 'Тарифы Buff', en: 'Buff plans' },
  'plans.text': {
    ru: 'Агент работает на всех ваших устройствах сразу; лимит общий — на 5 часов и на неделю. Все модели — на любом тарифе.',
    en: 'The agent works on all your devices at once; one limit — for 5 hours and for a week. Every model on every plan.',
  },
  'plans.price': { ru: '{price} ₽ в месяц', en: '{price} ₽ a month' },
  'plans.base': { ru: 'Для задач каждый день', en: 'For everyday tasks' },
  'plans.size': { ru: 'В {size} раза больше работы агента', en: '{size}× the agent’s work' },
  'plans.sizeMany': { ru: 'В {size} раз больше работы агента', en: '{size}× the agent’s work' },
  'plans.yours': { ru: 'ваш тариф', en: 'your plan' },
  'plans.where': {
    ru: 'Подписка оформляется на сайте buff.systems. Как только она начнётся, чаты откроются здесь сами.',
    en: 'You get a subscription at buff.systems. Once it starts, the chats open here by themselves.',
  },
  'plans.site': { ru: 'Открыть buff.systems', en: 'Open buff.systems' },
  'plans.none': {
    ru: 'Список тарифов не загрузился — он есть на сайте buff.systems.',
    en: 'The plans did not load — they are on buff.systems.',
  },
})
