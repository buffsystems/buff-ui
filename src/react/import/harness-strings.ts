/*
  The words of moving a Claude Code and Codex setup into Buff Code (#1138), Russian and English:
  the offer, the background progress line, the result and the settings section.
*/
import type { Locale } from '../../shared/locale.ts'
import type { HarnessGroupKind, HarnessScope } from '../../shared/harness-import-model.ts'

const STRINGS = {
  offerMachine: [
    'Перенести настройки из Claude Code и Codex?',
    'Bring over your Claude Code and Codex setup?',
  ],
  offerMachineLead: [
    'На этой машине есть настройки и чаты Claude Code и Codex. Buff Code скопирует отмеченное в свои файлы — файлы Claude Code и Codex останутся как были.',
    'This machine has Claude Code and Codex settings and chats. Buff Code copies what you tick into its own files — the Claude Code and Codex files stay as they are.',
  ],
  offerProject: [
    'Перенести настройки проекта «{project}»?',
    'Bring over the setup of “{project}”?',
  ],
  offerProjectLead: [
    'В этом проекте есть настройки Claude Code и Codex. Buff Code скопирует отмеченное — их файлы останутся как были.',
    'This project has Claude Code and Codex settings. Buff Code copies what you tick — their files stay as they are.',
  ],
  later: [
    'Ответ запомним: окно, консоль и телефон не спросят снова. Перенести можно и позже: Настройки → Импорт.',
    'Your answer is remembered: the window, the console and the phone won’t ask again. You can do it later too: Settings → Import.',
  ],
  move: ['Перенести', 'Bring over'],
  decline: ['Не переносить', 'Don’t bring over'],

  mcp: ['Серверы MCP', 'MCP servers'],
  commands: ['Команды и агенты', 'Commands and agents'],
  claudeFiles: ['Другие файлы из .claude', 'Other files from .claude'],
  claudeInstructions: ['Инструкции Claude Code', 'Claude Code instructions'],
  instructions: ['Инструкции Codex', 'Codex instructions'],
  memory: ['Память Codex', 'Codex memory'],
  memoryProject: ['Память проекта', 'Project memory'],
  claudeMemory: ['Память Claude Code', 'Claude Code memory'],
  projects: ['Проекты', 'Projects'],
  chats: ['Чаты', 'Chats'],
  personalMcp: ['Ваши серверы MCP для этого проекта', 'Your MCP servers for this project'],
  works: ['Уже работает', 'Already works'],

  mcpTo: ['В настройки Buff Code на этой машине', 'Into Buff Code’s settings on this machine'],
  commandsTo: [
    'В команды и агенты Buff Code на этой машине',
    'Into Buff Code’s commands and agents on this machine',
  ],
  repoTo: ['В репозиторий, .buffcode/', 'Into the repository, .buffcode/'],
  claudeFilesTo: [
    'В репозиторий, .buffcode/, с той же структурой; ссылки на .claude/ поведут на копии',
    'Into the repository, .buffcode/, same layout; links to .claude/ lead to the copies',
  ],
  claudeInstructionsTo: [
    'Из-за AGENTS.md Buff Code их не читает — подключим импортом в его .buff/AGENTS.md; AGENTS.md и CLAUDE.md не меняются',
    'AGENTS.md hides them from Buff Code — an import in its own .buff/AGENTS.md brings them in; AGENTS.md and CLAUDE.md stay as they are',
  ],
  instructionsTo: ['В общие инструкции Buff Code', 'Into Buff Code’s general instructions'],
  memoryTo: ['В память Buff Code', 'Into Buff Code’s memory'],
  memoryProjectTo: [
    'Автопамять Claude Code и память агентов — в память проекта в Buff Code',
    'Claude Code auto memory and agent memory — into the project’s Buff Code memory',
  ],
  claudeMemoryTo: [
    'В память проектов Buff Code, память агентов — в память агентов Buff Code',
    'Into the projects’ Buff Code memory, agent memory into Buff Code’s agent memory',
  ],
  projectsTo: [
    'В проекты Buff Code — только папки, которые есть на диске',
    'Into Buff Code’s projects — only folders that exist on disk',
  ],
  chatsTo: [
    'Целиком, с шагами инструментов, в своих проектах и с исходными датами. Переносятся в фоне, их можно продолжить в Buff Code.',
    'In full, tool steps included, in their projects and with their original dates. They come over in the background and can be continued in Buff Code.',
  ],
  personalMcpTo: [
    'В ваши настройки проекта, вне репозитория: в них могут быть токены',
    'Into your own project settings, outside the repository: they may hold tokens',
  ],
  worksTo: [
    'Buff Code читает их на месте — переносить не нужно',
    'Buff Code reads these in place — nothing to bring over',
  ],

  partOf: ['{picked} из {total}', '{picked} of {total}'],
  exists: ['уже есть — пропустим', 'already here — will be skipped'],
  unreadable: ['не прочитан: {reason}', 'not read: {reason}'],
  excluded: ['не переносится: {reason}', 'not brought over: {reason}'],

  progress: ['Переносим чаты из Claude Code и Codex', 'Bringing over Claude Code and Codex chats'],
  progressOf: ['{done} из {total}', '{done} of {total}'],

  result: ['Перенос закончен', 'Done bringing it over'],
  moved: ['перенесено: {n}', 'brought over: {n}'],
  already: ['уже было: {n}', 'already here: {n}'],
  skipped: ['пропущено: {n}', 'skipped: {n}'],
  done: ['Готово', 'Done'],

  section: ['Claude Code и Codex', 'Claude Code and Codex'],
  sectionHint: [
    'Перенесите в Buff Code серверы MCP, команды, агентов, проекты и чаты из Claude Code и Codex. Их файлы не меняются.',
    'Bring MCP servers, commands, agents, projects and chats from Claude Code and Codex over to Buff Code. Their files stay unchanged.',
  ],
  sectionAction: ['Найти, что перенести', 'Find what to bring over'],
} satisfies Record<string, [string, string]>

export type HarnessWord = keyof typeof STRINGS

export function harnessTr(locale: Locale) {
  const at = locale === 'en' ? 1 : 0
  return (key: HarnessWord, vars: Record<string, string | number> = {}): string =>
    STRINGS[key][at].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`))
}

/** The heading of a group: the memory of the machine is Codex's, of a project — the project's. */
export const groupTitle = (kind: HarnessGroupKind, scope: HarnessScope): HarnessWord =>
  kind === 'memory' && scope === 'project' ? 'memoryProject' : kind

const MACHINE_TO: Record<HarnessGroupKind, HarnessWord> = {
  mcp: 'mcpTo',
  commands: 'commandsTo',
  claudeFiles: 'claudeFilesTo',
  claudeInstructions: 'claudeInstructionsTo',
  instructions: 'instructionsTo',
  memory: 'memoryTo',
  claudeMemory: 'claudeMemoryTo',
  projects: 'projectsTo',
  chats: 'chatsTo',
  personalMcp: 'personalMcpTo',
  works: 'worksTo',
}
const PROJECT_TO: Partial<Record<HarnessGroupKind, HarnessWord>> = {
  mcp: 'repoTo',
  commands: 'repoTo',
  memory: 'memoryProjectTo',
}

/** Where a group goes, said under its heading. */
export const groupTarget = (kind: HarnessGroupKind, scope: HarnessScope): HarnessWord =>
  (scope === 'project' && PROJECT_TO[kind]) || MACHINE_TO[kind]
