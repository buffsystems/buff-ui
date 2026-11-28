import { defineStrings } from '../i18n.ts'

/** The words of the chat plugins screen (#595). */
export const S = defineStrings({
  'plugins.title': { ru: 'Плагины чатов', en: 'Chat plugins' },
  'plugins.lead': {
    ru: 'Плагин чатов рисует блок ответа как визуализацию — график, схему, доску. Чтобы появился новый, откройте самонастройку и скажите, что хотите видеть: агент сделает плагин, проверит его и покажет.',
    en: 'A chat plugin draws a block of an answer as a visual — a chart, a diagram, a board. To get a new one, open Self-setup and say what you want to see: the agent makes the plugin, tests it and shows you.',
  },
  'plugins.builtin': { ru: 'Встроенные', en: 'Built in' },
  'plugins.draft': { ru: 'Черновики — ещё не сохранены', en: 'Drafts — not saved yet' },
  'plugins.change': { ru: 'Изменить с ИИ', en: 'Change with AI' },
  'plugins.user': { ru: 'Ваши — во всех проектах', en: 'Yours — in all projects' },
  'plugins.local': { ru: 'Ваши — только в этом проекте', en: 'Yours — in this project only' },
  'plugins.on': { ru: 'Включён', en: 'On' },
  'plugins.offBadge': { ru: 'Выключен', en: 'Off' },
  'plugins.broken': { ru: 'Не работает', en: 'Broken' },
  'plugins.enabled': { ru: 'Рисовать блоки этого плагина', en: 'Draw this plugin’s blocks' },
  'plugins.enabledHint': {
    ru: 'Выключенный плагин остаётся на машине: его блоки показываются кодом, и модель о нём не знает.',
    en: 'A plugin that is off stays on the machine: its blocks are shown as code, and the model does not know of it.',
  },
  'plugins.draws': { ru: 'Рисует блоки: {blocks}', en: 'Draws blocks: {blocks}' },
  'plugins.example': { ru: 'Пример', en: 'Example' },
  'plugins.empty': { ru: 'Плагинов пока нет', en: 'No plugins yet' },
  'plugins.failed': { ru: 'Не удалось прочитать плагины', en: 'Could not read the plugins' },
  'plugins.failedText': {
    ru: 'Возможно, на этой машине версия без плагинов чатов.',
    en: 'This machine may run a version without chat plugins.',
  },
})
