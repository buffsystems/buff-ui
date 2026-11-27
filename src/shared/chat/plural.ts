// Which plural form a whole number takes, in Russian and English. The rule is written out: the
// phone runs on Hermes, whose Intl has no PluralRules.

export type PluralForm = 'one' | 'few' | 'many' | 'other'

/** Russian: 1, 21 → one; 2–4, 22–24 → few; the rest → many. English: 1 → one; the rest → other. */
export function pluralForm(n: number, locale: string): PluralForm {
  if (!locale.startsWith('ru')) return n === 1 ? 'one' : 'other'
  const ten = n % 10
  const hundred = n % 100
  if (ten === 1 && hundred !== 11) return 'one'
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return 'few'
  return 'many'
}
