// A file on its way to the phone (#809): how much came, of how much, and how long is left — the
// words under its progress bar. Pure.
import type { Locale } from './locale.ts'
import type { Translate } from './translate.ts'

/** A download in flight: bytes come and expected; seconds left, once the speed is known. */
export interface Download {
  done: number
  total: number
  eta?: number
}

const UNITS: Record<Locale, [string, string, string, string]> = {
  ru: ['Б', 'КБ', 'МБ', 'ГБ'],
  en: ['B', 'KB', 'MB', 'GB'],
}

/**
 * «312 КБ», «1,2 МБ» / «312 KB», «1.2 MB» — a file's size in the page's language. The ONE size
 * formatter of every client (#972, C1-09): the phone, the window and the web say a size alike.
 * Written out, not `Intl`: the phone's engine has no number formats to rely on.
 */
export function sizeLabel(bytes: number, locale: Locale = 'en'): string {
  const units = UNITS[locale]
  const tenth = (n: number) => {
    const text = String(Math.round(n * 10) / 10)
    return locale === 'ru' ? text.replace('.', ',') : text
  }
  if (bytes < 1024) return `${bytes} ${units[0]}`
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} ${units[1]}`
  if (bytes < 1024 ** 3) return `${tenth(bytes / 1024 ** 2)} ${units[2]}`
  return `${tenth(bytes / 1024 ** 3)} ${units[3]}`
}

function etaLabel(seconds: number, t: Translate): string {
  if (seconds < 1) return t('common.etaAlmost')
  if (seconds < 60) return t('common.etaSeconds', { n: Math.ceil(seconds) })
  return t('common.etaMinutes', { n: Math.ceil(seconds / 60) })
}

/** «1.2 MB из 3.4 MB · ещё ~5 с»; without an estimate yet — the sizes alone. */
export function downloadLabel(d: Download, t: Translate, locale: Locale = 'en'): string {
  const sizes = t('common.downloadOf', {
    done: sizeLabel(d.done, locale),
    total: sizeLabel(d.total, locale),
  })
  return d.eta === undefined ? sizes : `${sizes} · ${etaLabel(d.eta, t)}`
}

/** The share that came, 0…1. */
export function downloadShare(d: Download): number {
  return d.total > 0 ? Math.min(1, Math.max(0, d.done / d.total)) : 0
}
