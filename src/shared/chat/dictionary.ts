// The words of the shared chat logic (#972). The functions that speak (words.ts, commands.ts)
// take a translator; the table they read lives here once, for every client: the web spreads it
// into its own dictionary and passes its translator, a client without one calls chatWords().
import { wordsEn } from './words-en.ts'
import { wordsRu } from './words-ru.ts'

export type Locale = 'ru' | 'en'
export type WordKey = keyof typeof wordsRu
export type Vars = Record<string, string | number>
/** A key and its variables in, words out. A client's translator over more keys fits as well. */
export type Translate<K extends string = WordKey> = (key: K, vars?: Vars) => string

const WORDS: Record<Locale, Record<WordKey, string>> = { ru: wordsRu, en: wordsEn }

/** `{name}` in the words replaced by the variable of that name; an unknown one stays as written. */
export function fill(words: string, vars?: Vars): string {
  return vars
    ? words.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match,
      )
    : words
}

/** The shared table as a translator. */
export function chatWords(locale: Locale): Translate {
  const words = WORDS[locale]
  return (key, vars) => fill(words[key], vars)
}
