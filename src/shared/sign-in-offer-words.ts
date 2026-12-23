/*
  The words of the quiet offer to sign in to code.buff.systems (#1238), Russian and English. The
  console says the same: `BuffFirstRun.OFFER` in Buff Code.
*/
import type { Locale } from './locale.ts'

const WORDS = {
  title: ['Войдите в Buff', 'Sign in to Buff'],
  text: [
    'Модели по подписке code.buff.systems — одной на компьютер, телефон и браузер.',
    'Models come with your code.buff.systems subscription — one for the computer, the phone and the browser.',
  ],
  signIn: ['Войти', 'Sign in'],
  own: ['Подключить свой провайдер', 'Connect your own provider'],
  close: ['Скрыть предложение', 'Hide the offer'],
} as const

export type SignInOfferWord = keyof typeof WORDS

export const signInOfferWords =
  (locale: Locale) =>
  (word: SignInOfferWord): string =>
    WORDS[word][locale === 'ru' ? 0 : 1]
