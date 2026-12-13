// Fixtures of the Claude Code and Codex offer (#1138): what a busy machine and one of its projects
// hold. The engine words details and reasons in the window's language, so they come in both.
import { harnessDefaultPick } from '../src/shared/harness-import-model.ts'
import type {
  HarnessGroup,
  HarnessItem,
  HarnessOfferView,
  HarnessResultGroup,
} from '../src/shared/harness-import-model.ts'

type Lang = 'ru' | 'en'
const w = (lang: Lang, ru: string, en: string) => (lang === 'en' ? en : ru)

const claude = (name: string, detail?: string, more: Partial<HarnessItem> = {}): HarnessItem => ({
  name,
  source: 'claude',
  detail,
  ...more,
})
const codex = (name: string, detail?: string, more: Partial<HarnessItem> = {}): HarnessItem => ({
  name,
  source: 'codex',
  detail,
  ...more,
})

const PROJECTS = [
  claude('~/work/shop-api'),
  claude('~/work/billing-service'),
  codex('~/work/mobile-app'),
  claude('~/work/infra'),
  codex('~/work/data-pipeline'),
  claude('~/work/site', undefined, { state: 'exists' }),
  codex('~/work/ml-experiments'),
  claude('~/work/admin-panel'),
  claude('~/work/notifications'),
  codex('~/work/search-indexer'),
  claude('~/oss/markdown-lint'),
  codex('~/oss/tiny-http'),
  claude('~/notes', undefined, { state: 'exists' }),
  claude('~/tmp/spike-websockets'),
]

/** One project's chats listed one by one: title and the date it was last written in. */
function notificationChats(lang: Lang): HarnessItem[] {
  const chat = (ru: string, en: string, ruDate: string, enDate: string) =>
    claude(w(lang, ru, en), w(lang, ruDate, enDate))
  return [
    chat('Очередь писем на Redis', 'A mail queue on Redis', '12 ноября', '12 November'),
    chat('Шаблоны пуш-уведомлений', 'Push notification templates', '9 ноября', '9 November'),
    chat('Почему письма уходят дважды', 'Why mail goes out twice', '2 ноября', '2 November'),
    chat('Отписка в один клик', 'One-click unsubscribe', '28 октября', '28 October'),
    chat('Тесты для вебхуков', 'Tests for the webhooks', '21 октября', '21 October'),
    chat('Лимиты отправки SMS', 'SMS sending limits', '3 октября', '3 October'),
  ]
}

/**
 * Partly picked (the owner's «точечно»): one MCP server left out, one project's chats left out
 * and two chats of another.
 */
export function partialPick(offer: HarnessOfferView): string[] {
  const out = (key: string) => (k: string) => k !== key && !k.startsWith(`${key}/`)
  const chats = offer.groups.find((g) => g.kind === 'chats')?.items ?? []
  const notifications = chats.find((item) => item.name === 'notifications')?.children ?? []
  const skip = [
    'mcp/claude:postgres',
    'chats/claude:billing-service',
    ...notifications.slice(2, 4).map((c) => `chats/claude:notifications/claude:${c.name}`),
  ]
  return [...harnessDefaultPick(offer.groups)].filter((k) => skip.every((key) => out(key)(k)))
}

export function machineOffer(lang: Lang): HarnessOfferView {
  const cmd = w(lang, 'команда', 'command')
  const agent = w(lang, 'агент', 'agent')
  const groups: HarnessGroup[] = [
    {
      kind: 'mcp',
      items: [
        claude('github', '~/.claude.json'),
        claude('postgres', '~/.claude.json'),
        claude('playwright', '~/.claude.json', { state: 'exists' }),
        claude('linear', '~/.claude.json'),
        codex('sentry', '~/.codex/config.toml'),
        codex('context7', '~/.codex/config.toml'),
      ],
    },
    {
      kind: 'commands',
      items: [
        claude('/review-pr', cmd),
        claude('/fix-issue', cmd),
        claude('/release-notes', cmd),
        claude('/deploy-check', cmd),
        claude('/explain', cmd),
        claude('/write-tests', cmd),
        codex('/changelog', cmd),
        codex('/refactor', cmd),
        claude('/standup', cmd, {
          state: 'unreadable',
          reason: w(lang, 'ошибка в заголовке YAML, строка 3', 'broken YAML header, line 3'),
        }),
        claude('code-reviewer', agent),
        claude('test-runner', agent),
        codex('docs-writer', agent),
      ],
    },
    { kind: 'instructions', items: [codex('~/.codex/AGENTS.md')] },
    { kind: 'memory', items: [codex('~/.codex/memories', w(lang, 'заметок: 23', 'notes: 23'))] },
    {
      kind: 'claudeMemory',
      items: [
        claude('shop-api', w(lang, 'заметок: 18', 'notes: 18')),
        claude('billing-service', w(lang, 'заметок: 9', 'notes: 9')),
        claude('infra', w(lang, 'заметок: 4', 'notes: 4')),
        claude('code-reviewer', w(lang, 'память агента', 'agent memory')),
        claude('test-runner', w(lang, 'память агента', 'agent memory')),
      ],
    },
    { kind: 'projects', items: PROJECTS },
    {
      kind: 'chats',
      items: [
        claude('shop-api', undefined, { count: 96 }),
        claude('billing-service', undefined, { count: 71 }),
        codex('mobile-app', undefined, { count: 54 }),
        claude('infra', undefined, { count: 48 }),
        codex('data-pipeline', undefined, { count: 41 }),
        claude('site', undefined, { count: 37 }),
        codex('ml-experiments', undefined, { count: 33 }),
        claude('notifications', undefined, { children: notificationChats(lang) }),
        claude(w(lang, 'Вне проектов', 'Outside projects'), undefined, { count: 26 }),
      ],
    },
    {
      kind: 'works',
      items: [
        claude('~/.claude/CLAUDE.md'),
        claude('~/.claude/skills', w(lang, 'навыков: 5', 'skills: 5')),
      ],
    },
  ]
  return { scope: 'machine', groups }
}

export function projectOffer(lang: Lang): HarnessOfferView {
  const cmd = w(lang, 'команда', 'command')
  return {
    scope: 'project',
    project: 'shop-api',
    groups: [
      {
        kind: 'mcp',
        items: [
          claude('postgres', '.mcp.json'),
          claude('stripe', '.mcp.json', {
            notes: [
              w(
                lang,
                '${STRIPE_KEY:-test} записано как «test»: у Buff Code нет значения по умолчанию',
                '${STRIPE_KEY:-test} written as «test»: Buff Code has no default value',
              ),
            ],
          }),
          claude('github', '.mcp.json', { state: 'exists' }),
        ],
      },
      {
        kind: 'commands',
        items: [
          claude('/migrate', cmd),
          claude('/seed-db', cmd),
          claude('api-reviewer', w(lang, 'агент', 'agent')),
          codex('/bench', cmd),
        ],
      },
      {
        kind: 'memory',
        items: [
          claude('MEMORY.md', w(lang, 'автопамять, заметок: 18', 'auto memory, notes: 18'), {
            state: 'exists',
          }),
          claude('api-reviewer', w(lang, 'память агента', 'agent memory'), { state: 'exists' }),
        ],
      },
      {
        kind: 'personalMcp',
        items: [claude('sentry', '~/.claude.json'), claude('grafana', '~/.claude.json')],
      },
      {
        kind: 'works',
        items: [
          claude('CLAUDE.md'),
          claude('.claude/rules', w(lang, 'файлов: 3', 'files: 3')),
          claude('.claude/skills', w(lang, 'навыков: 2', 'skills: 2')),
        ],
      },
    ],
  }
}

export function machineResult(lang: Lang): HarnessResultGroup[] {
  return [
    {
      kind: 'mcp',
      moved: 5,
      already: 1,
      skipped: [],
      notes: [
        {
          name: 'stripe',
          reason: w(
            lang,
            '${STRIPE_KEY:-test} записано как «test»: у Buff Code нет значения по умолчанию',
            '${STRIPE_KEY:-test} written as «test»: Buff Code has no default value',
          ),
        },
      ],
    },
    {
      kind: 'commands',
      moved: 11,
      already: 0,
      skipped: [
        {
          name: '/standup',
          reason: w(lang, 'ошибка в заголовке YAML, строка 3', 'broken YAML header, line 3'),
        },
      ],
    },
    { kind: 'instructions', moved: 1, already: 0, skipped: [] },
    { kind: 'memory', moved: 1, already: 0, skipped: [] },
    { kind: 'claudeMemory', moved: 5, already: 0, skipped: [] },
    { kind: 'projects', moved: 12, already: 2, skipped: [] },
    {
      kind: 'chats',
      moved: 410,
      already: 0,
      skipped: [
        {
          name: w(lang, 'shop-api · чат от 3 марта', 'shop-api · chat of 3 March'),
          reason: w(lang, 'файл чата обрывается на середине', 'the chat file breaks off midway'),
        },
        {
          name: w(lang, 'mobile-app · чат от 19 августа', 'mobile-app · chat of 19 August'),
          reason: w(lang, 'файл чата пуст', 'the chat file is empty'),
        },
      ],
    },
  ]
}
