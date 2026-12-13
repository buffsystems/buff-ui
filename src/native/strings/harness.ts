import { defineStrings } from '../i18n.ts'

/** Bringing a Claude Code and Codex setup over to Buff Code on the paired computer (#1138). */
export const S = defineStrings({
  'harness.offerMachine': {
    ru: 'Перенести настройки из Claude Code и Codex?',
    en: 'Bring over your Claude Code and Codex setup?',
  },
  'harness.offerMachineLead': {
    ru: 'На машине «{machine}» есть настройки и чаты Claude Code и Codex. Buff Code скопирует отмеченное в свои файлы — файлы Claude Code и Codex останутся как были.',
    en: '“{machine}” has Claude Code and Codex settings and chats. Buff Code copies what you tick into its own files — the Claude Code and Codex files stay as they are.',
  },
  'harness.offerProject': {
    ru: 'Перенести настройки проекта «{project}»?',
    en: 'Bring over the setup of “{project}”?',
  },
  'harness.offerProjectLead': {
    ru: 'В этом проекте есть настройки Claude Code и Codex. Buff Code скопирует отмеченное — их файлы останутся как были.',
    en: 'This project has Claude Code and Codex settings. Buff Code copies what you tick — their files stay as they are.',
  },
  'harness.later': {
    ru: 'Ответ запомним: окно, консоль и телефон не спросят снова. Перенести можно и позже: Настройки → Импорт.',
    en: 'Your answer is remembered: the window, the console and the phone won’t ask again. You can do it later too: Settings → Import.',
  },
  'harness.move': { ru: 'Перенести', en: 'Bring over' },
  'harness.decline': { ru: 'Не переносить', en: 'Don’t bring over' },
  'harness.show': { ru: 'Что внутри', en: 'What’s inside' },
  'harness.hide': { ru: 'Скрыть', en: 'Hide' },

  'harness.mcp': { ru: 'Серверы MCP', en: 'MCP servers' },
  'harness.commands': { ru: 'Команды и агенты', en: 'Commands and agents' },
  'harness.claudeFiles': { ru: 'Другие файлы из .claude', en: 'Other files from .claude' },
  'harness.claudeInstructions': { ru: 'Инструкции Claude Code', en: 'Claude Code instructions' },
  'harness.instructions': { ru: 'Инструкции Codex', en: 'Codex instructions' },
  'harness.memory': { ru: 'Память Codex', en: 'Codex memory' },
  'harness.memoryProject': { ru: 'Память проекта', en: 'Project memory' },
  'harness.claudeMemory': { ru: 'Память Claude Code', en: 'Claude Code memory' },
  'harness.projects': { ru: 'Проекты', en: 'Projects' },
  'harness.chats': { ru: 'Чаты', en: 'Chats' },
  'harness.personalMcp': {
    ru: 'Ваши серверы MCP для этого проекта',
    en: 'Your MCP servers for this project',
  },
  'harness.works': { ru: 'Уже работает', en: 'Already works' },

  'harness.mcpTo': {
    ru: 'В настройки Buff Code на этой машине',
    en: 'Into Buff Code’s settings on this machine',
  },
  'harness.commandsTo': {
    ru: 'В команды и агенты Buff Code на этой машине',
    en: 'Into Buff Code’s commands and agents on this machine',
  },
  'harness.repoTo': { ru: 'В репозиторий, .buffcode/', en: 'Into the repository, .buffcode/' },
  'harness.claudeFilesTo': {
    ru: 'В репозиторий, .buffcode/, с той же структурой; ссылки на .claude/ поведут на копии',
    en: 'Into the repository, .buffcode/, same layout; links to .claude/ lead to the copies',
  },
  'harness.claudeInstructionsTo': {
    ru: 'Из-за AGENTS.md Buff Code их не читает — подключим импортом в его .buff/AGENTS.md; AGENTS.md и CLAUDE.md не меняются',
    en: 'AGENTS.md hides them from Buff Code — an import in its own .buff/AGENTS.md brings them in; AGENTS.md and CLAUDE.md stay as they are',
  },
  'harness.instructionsTo': {
    ru: 'В общие инструкции Buff Code',
    en: 'Into Buff Code’s general instructions',
  },
  'harness.memoryTo': { ru: 'В память Buff Code', en: 'Into Buff Code’s memory' },
  'harness.memoryProjectTo': {
    ru: 'Автопамять Claude Code и память агентов — в память проекта в Buff Code',
    en: 'Claude Code auto memory and agent memory — into the project’s Buff Code memory',
  },
  'harness.claudeMemoryTo': {
    ru: 'В память проектов Buff Code, память агентов — в память агентов Buff Code',
    en: 'Into the projects’ Buff Code memory, agent memory into Buff Code’s agent memory',
  },
  'harness.projectsTo': {
    ru: 'В проекты Buff Code — только папки, которые есть на диске',
    en: 'Into Buff Code’s projects — only folders that exist on disk',
  },
  'harness.chatsTo': {
    ru: 'Целиком, с шагами инструментов, в своих проектах и с исходными датами. Переносятся в фоне, их можно продолжить в Buff Code.',
    en: 'In full, tool steps included, in their projects and with their original dates. They come over in the background and can be continued in Buff Code.',
  },
  'harness.personalMcpTo': {
    ru: 'В ваши настройки проекта, вне репозитория: в них могут быть токены',
    en: 'Into your own project settings, outside the repository: they may hold tokens',
  },
  'harness.worksTo': {
    ru: 'Buff Code читает их на месте — переносить не нужно',
    en: 'Buff Code reads these in place — nothing to bring over',
  },

  'harness.partOf': { ru: '{picked} из {total}', en: '{picked} of {total}' },
  'harness.exists': { ru: 'уже есть — пропустим', en: 'already here — will be skipped' },
  'harness.unreadable': { ru: 'не прочитан: {reason}', en: 'not read: {reason}' },
  'harness.excluded': { ru: 'не переносится: {reason}', en: 'not brought over: {reason}' },

  'harness.progress': {
    ru: 'Переносим чаты · {done} из {total}',
    en: 'Bringing chats over · {done} of {total}',
  },
  'harness.progressFrom': { ru: 'Из Claude Code и Codex', en: 'From Claude Code and Codex' },

  'harness.result': { ru: 'Перенос закончен', en: 'Done bringing it over' },
  'harness.counts': {
    ru: 'перенесено: {moved} · уже было: {already} · пропущено: {skipped}',
    en: 'brought over: {moved} · already here: {already} · skipped: {skipped}',
  },
  'harness.done': { ru: 'Готово', en: 'Done' },
})
