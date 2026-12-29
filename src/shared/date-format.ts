const made = new Map<string, Intl.DateTimeFormat>()

/**
 * The system's date formatter, made once for the same words (#1303): making one costs a phone far
 * more than using it, and a chat being written names its times several times a second. Another time
 * zone is another formatter — the traveller's clock is not the old one.
 */
export function dateFormat(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${new Date().getTimezoneOffset()}|${JSON.stringify(options)}`
  let format = made.get(key)
  if (!format) made.set(key, (format = new Intl.DateTimeFormat(locale, options)))
  return format
}
