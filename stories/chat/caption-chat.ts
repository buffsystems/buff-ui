// A real chat that worked in silence (#1072): «Поддержка DeepSeek v4.1 flash в maya и strata» on
// the fast tier — 46 rounds of the model, text only in the last one. The short thoughts and the
// actions are the chat's own (commands shortened); the long thoughts stand in by their length.
import type { MessageRec, PartRec } from '../../src/shared/chat/index.ts'
import type { WorkChat } from './work-states.ts'

const SEC = 1000
const DIR = '/home/user/projects/issledovaniya'
const RES = `${DIR}/research`

/** A long thought: more than a caption's words, so it stays a row of its own. */
const LONG =
  'The user asks about two projects and a model release. Nothing in the working folder names them, so they are probably public projects; I should look at their repositories, their model tables and their release notes, then compare the hardware and the speeds people measured.'

type Tool = [name: string, input: Record<string, string>]
type Round = { think?: string; tools: Tool[] }

const sh = (command: string): Tool => ['shell', { command }]
const rd = (path: string): Tool => ['read', { path }]
const r = (think: string | undefined, ...tools: Tool[]): Round => ({
  ...(think ? { think } : {}),
  tools,
})

const ROUNDS: Round[] = [
  r('Let me look at the projects in the working directory.', sh(`ls -la ${DIR}`)),
  r(LONG, sh(`cd ${DIR} && find . -maxdepth 3 -type d | head -100`)),
  r(
    'No "maya" or "strata" directories visible. Let me search.',
    sh(`cd ${DIR} && grep -ril "maya\\|strata" --include="*.md" . | head`),
  ),
  r(undefined, sh(`cd ${DIR} && grep -ril "maya\\|strata" . | grep -v node_modules | head`)),
  r(LONG, rd(`${DIR}/otchet-code-buff-systems.md`)),
  r(LONG, sh('find / -type d \\( -iname "maya" -o -iname "strata" \\) 2>/dev/null')),
  r(undefined, sh('ls -la /home/user; ls -la /home/user/projects')),
  r(LONG, sh(`cd ${DIR} && ls -la upstream site relay`)),
  r(
    LONG,
    sh(`cd ${DIR}/site && for w in maya strata deepseek flash 1017; do grep -ril $w .; done`),
  ),
  r(LONG, sh(`cd ${DIR} && find . -maxdepth 4 -name ".git"`)),
  r(
    'Let me check under /root or other mount points for maya/strata. Search for filenames containing maya/strata.',
    sh('find / -iname "*maya*" -o -iname "*strata*" 2>/dev/null | head'),
  ),
  r(LONG, ['websearch', { query: '"DeepSeek" "v4.1" flash 1017' }]),
  r('Good, the model is real. Now "maya" and "strata" projects. Search.', [
    'websearch',
    { query: 'Maya LLM inference server project GitHub Strata' },
  ]),
  r(
    LONG,
    ['webfetch', { url: 'https://github.com/mw00/project-maya' }],
    ['webfetch', { url: 'https://github.com/Niko1221/Strata' }],
  ),
  r(LONG, sh('curl -sL https://raw.githubusercontent.com/mw00/project-maya/main/README.md')),
  r(LONG, sh(`cd ${DIR} && mkdir -p research && cd research && curl -sLO …`)),
  r(undefined, sh(`cd ${RES} && grep -n -i "deepseek" maya-README.md | head`)),
  r(undefined, rd(`${RES}/maya-README.md`)),
  r(
    'Excellent. Now Strata docs. Check if DeepSeek is mentioned.',
    sh(`cd ${RES} && for f in strata-MODELS.md strata-AGENTS.md; do grep -n -i deepseek $f; done`),
  ),
  r(LONG, sh(`cd ${RES} && curl -sL "https://api.github.com/repos/Niko1221/Strata/releases"`)),
  r(
    'The JSON is likely compact. Let me parse with python/jq.',
    sh(`cd ${RES} && python3 -c "import json; d=json.load(open('releases.json'))"`),
  ),
  r(LONG, sh(`cd ${RES} && curl -sL https://raw.githubusercontent.com/Niko1221/Strata/v0.2.13/…`)),
  r(LONG, sh(`cd ${RES} && cat strata-DEEPSEEK_MAC.md`)),
  r(LONG, sh(`cd ${RES} && curl -sL "https://api.github.com/repos/Niko1221/Strata/compare/…"`)),
  r(
    LONG,
    sh(`cd ${RES} && for f in DEEPSEEK41.md DEEPSEEK_MAC.md MODELS.md; do curl -sLO …; done`),
  ),
  r(undefined, rd(`${RES}/v0213-DEEPSEEK41.md`)),
  r(
    'This is rich. Need the rest of the doc for hardware table maybe and speed benchmarks. Read remainder.',
    rd(`${RES}/v0213-DEEPSEEK41.md`),
  ),
  r('Now README at v0.2.13 for DeepSeek table and speeds.', rd(`${RES}/v0213-README.md`)),
  r(LONG, sh(`cd ${RES} && grep -n -i "deepseek" v0213-COMMUNITY_BENCHMARKS.md`)),
  r(LONG, sh(`cd ${RES} && python3 -c "import json; …"`)),
  r(LONG, sh(`cd ${RES} && curl -sL https://api.github.com/repos/Niko1221/Strata/tags`)),
  r(LONG, sh(`cd ${RES} && python3 -c "import json,re; …"`)),
  r(LONG, sh(`cd ${RES} && for tag in v0.2.13 v0.2.14 v0.2.23; do echo $tag; done`)),
  r(LONG, ['webfetch', { url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017' }]),
  r(LONG, sh(`cd ${RES} && curl -sL https://raw.githubusercontent.com/mw00/project-maya/main/…`)),
  r(
    'No dedicated DeepSeek doc, but docs/MODELS.md likely has DeepSeek section with hardware. Fetch and search. Also docs/MEMORY.md for fit.',
    sh(
      `cd ${RES} && curl -sL https://raw.githubusercontent.com/mw00/project-maya/main/docs/MODELS.md`,
    ),
  ),
  r(undefined, rd(`${RES}/maya-MODELS.md`)),
  r(
    'Need current Maya release/date. GitHub releases.',
    sh(`cd ${RES} && curl -sL "https://api.github.com/repos/mw00/project-maya/releases"`),
  ),
  r(LONG, sh(`cd ${RES} && curl -sL "https://api.github.com/search/issues?q=deepseek+repo:…"`)),
  r(
    "Let's read issue 6072 and 6291 to know reason and official answer.",
    sh(`cd ${RES} && for n in 6072 6291 6048; do echo "===== #$n"; done`),
  ),
  r(LONG, ['skill', { name: 'visual-charts' }]),
  r(
    'Need horizontal bars for long category names. Read guide/xy.md for horizontal bar options (maybe just yAxis category).',
    rd('/home/user/.config/buff/chat-plugins/.builtin/charts/guide/xy.md'),
  ),
  r(LONG, sh(`cd ${RES} && python3 -c "import json,re; …"`)),
  r(LONG, ['write', { filePath: `${DIR}/otchet-maya-strata-deepseek-v4.1.md` }]),
  r(LONG, [
    'send_file',
    {
      path: `${DIR}/otchet-maya-strata-deepseek-v4.1.md`,
      note: 'Полный разбор Maya и Strata по DeepSeek-V4.1-Flash-1017: поддержка, кванты, железо, скорости и источники',
    },
  ]),
]

const ASK =
  'Изучи проекты maya и strata - меня интересует их поддержка модели DeepSeek v4.1 flash 1017 и на каком железе, с какой скоростью'
const ANSWER =
  'Разобрал оба проекта. Главное: **Maya поддерживает DeepSeek-V4.1-Flash-1017 сейчас, Strata — уже нет.** В Strata поддержку убрали в 0.2.14 (15.11.2026); последняя версия с ней — 0.2.13.'

/**
 * The chat as its records: `upTo` rounds of it, the last one's action still running — or the
 * whole of it, answered.
 */
export function captionChat(upTo?: number): WorkChat {
  let clock = 2 * SEC
  const over = upTo === undefined
  const rounds = over ? ROUNDS : ROUNDS.slice(0, upTo)
  const messages: MessageRec[] = [{ type: 'user', id: 'u1', text: ASK, time: { created: 0 } }]
  rounds.forEach((round, n) => {
    const created = clock
    const last = n === rounds.length - 1
    const content: PartRec[] = []
    if (round.think) {
      const at = clock
      clock += (round.think === LONG ? 3 : 1) * SEC
      content.push({
        type: 'reasoning',
        text: round.think,
        time: { created: at, completed: clock },
      })
    }
    round.tools.forEach(([name, input], k) => {
      const at = clock
      const running = !over && last
      clock += 3 * SEC
      content.push({
        type: 'tool',
        id: `t${n}_${k}`,
        name,
        state: { status: running ? 'running' : 'completed', input },
        time: { created: at, ran: at, ...(running ? {} : { completed: clock }) },
      })
    })
    messages.push({
      type: 'assistant',
      id: `a${n}`,
      content,
      time: { created, ...(over || !last ? { completed: clock } : {}) },
    })
  })
  if (over) {
    const at = clock
    clock += 20 * SEC
    messages.push({
      type: 'assistant',
      id: 'a-answer',
      content: [
        { type: 'reasoning', text: LONG, time: { created: at, completed: at + 8 * SEC } },
        { type: 'text', text: ANSWER },
      ],
      time: { created: at, completed: clock },
    })
    messages.push({ type: 'idle', id: 'i1', outcome: 'succeeded', time: { created: clock } })
  }
  return { messages, running: !over, now: clock + 3 * SEC }
}
