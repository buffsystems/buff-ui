import { defineStrings } from '../i18n.ts'

/** An automation's runs (#1100): the head of a run's chat and the runs' row of a project. */
export const S = defineStrings({
  'runs.automation': { ru: 'Автоматизация', en: 'Automation' },
  'runs.run': { ru: 'Запуск {when}', en: 'Run {when}' },
  'runs.previous': { ru: 'Предыдущий', en: 'Previous' },
  'runs.next': { ru: 'Следующий', en: 'Next' },
  'runs.all': { ru: 'Все запуски', en: 'All runs' },
  'runs.denied': { ru: 'Отклонено без вас: {n}', en: 'Refused while you were away: {n}' },
  'runs.count': { ru: 'Запусков: {n}', en: 'Runs: {n}' },
  'runs.paused': { ru: 'на паузе', en: 'paused' },
  'runs.deleted': { ru: 'удалена', en: 'deleted' },
  'runs.of': { ru: 'Запуски: {name}', en: 'Runs: {name}' },
})
