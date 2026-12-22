import { defineStrings } from '../i18n.ts'

/**
 * Claude Code of the paired computer (autonomous-dev/cloud-front#1174). The state and the limits
 * come worded by the computer; these are the screen's own headings and actions — the same words
 * the Buff Code window uses.
 */
export const S = defineStrings({
  'claude.title': { ru: 'Claude Code', en: 'Claude Code' },
  'claude.limits': { ru: 'Лимиты плана Claude Code', en: 'Limits of the Claude Code plan' },
  'claude.noLimits': {
    ru: 'Claude Code не назвал лимиты плана.',
    en: 'Claude Code has not told the limits of the plan.',
  },
  'claude.sessions': {
    ru: 'Сессии Claude Code, запущенные вне Buff Code',
    en: 'Claude Code sessions running outside Buff Code',
  },
  'claude.noSessions': { ru: 'Сейчас таких нет.', en: 'None are running now.' },
  'claude.working': { ru: 'работает', en: 'working' },
  'claude.waiting': { ru: 'ждёт', en: 'waiting' },
  // #1198: the session opens as a chat that follows it — watched here, continued in Claude Code.
  'claude.continue': { ru: 'Открыть в Buff Code', en: 'Open in Buff Code' },
  'claude.stop': { ru: 'Остановить', en: 'Stop' },
  'claude.stopTitle': {
    ru: 'Остановить эту сессию Claude Code?',
    en: 'Stop this Claude Code session?',
  },
  'claude.stopText': {
    ru: 'Сессия в {directory} будет остановлена. Её разговор останется у Claude Code.',
    en: 'The session in {directory} will be stopped. Its conversation stays with Claude Code.',
  },
  'claude.refresh': { ru: 'Обновить', en: 'Refresh' },
  'claude.failedTitle': {
    ru: 'Не удалось спросить Claude Code.',
    en: 'Could not ask Claude Code.',
  },
  'claude.failedText': {
    ru: 'Компьютер не ответил. Проверьте, что он на связи, и повторите.',
    en: 'The computer did not answer. Check that it is online and retry.',
  },
  'claude.open': { ru: 'Claude Code', en: 'Claude Code' },
})
