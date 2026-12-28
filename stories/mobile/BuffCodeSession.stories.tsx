import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  SessionScreen,
  type SessionScreenProps,
  type ActivityStep,
  type StepKind,
} from '../../src/native/screens/buffcode/index.ts'
import {
  changes,
  commands,
  filesRefused,
  git,
  machine,
  modelUnreachable,
  offline,
  permission,
  permissionEdit,
  planning,
  projects,
  questions,
  sessions,
  subagents,
  timeline,
  trust,
} from './fixtures-buffcode.ts'
import { withPhone } from './PhoneFrame.tsx'

/** Экран сессии: переключатель видов, лента, доки над композером, композер. */
const meta = {
  title: 'Mobile/BuffCode/Session',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
  // `base` is the props the stories share (and the Sidebar's stories borrow), not a story.
  excludeStories: ['base'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const base: SessionScreenProps = {
  install: machine,
  status: { kind: 'online' },
  session: sessions[0],
  project: projects[0],
  items: timeline,
  running: true,
  changes,
  git,
  model: 'Sonnet 5.5',
  agent: 'build',
  mode: 'edit',
  commands,
  // #947: the actions under a message.
  onCopyMessage: () => {},
  onShareMessage: () => {},
  // A chat is never a root page: the menu, then back (#1247).
  onMenu: () => {},
  onBack: () => {},
}

/** The turn is over, its background task still goes (#1215): the chat will go on by itself. */
export const WaitsBackground: Story = {
  render: () => <SessionScreen {...base} running={false} background />,
}

/** The latest messages are being asked for (#1242): the line stands where new ones will appear. */
export const Updating: Story = {
  render: () => <SessionScreen {...base} running={false} updating />,
}
/** The same for a reader further up: the way back to the end says it. */
export const UpdatingAbove: Story = {
  render: () => <SessionScreen {...base} running={false} updating initialScroll="top" />,
}

/** The machine works on the turn: the breathing brain and the timer under the timeline (#742). */
export const Running: Story = {
  render: () => <SessionScreen {...base} working={{ since: Date.now() - 42_000 }} />,
}
/**
 * A long turn under way (#1024): the line is the model's latest sentence — two lines at most —
 * with the clock beside it; under it how far it got, the action now and the live reasoning.
 */
export const RunningSentence: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ since: Date.now() - 222_000 }}
      items={[
        { kind: 'user', id: 'u', text: 'Разбери непрочитанную почту', when: '13:34' },
        {
          kind: 'activity',
          id: 'u:activity',
          state: 'running',
          line: 'Работает',
          doing:
            'Партия 4 готова (назначенная задача NOC-29448, заявка на подбор, упоминание в RBCAI-625). Читаю 17–18 ноября.',
          progress: { steps: '9 шагов', latest: 'Выполняет код' },
          live: {
            kind: 'thoughts',
            id: 'm1:r4',
            label: 'Размышляет',
            markdown:
              'Письма от 17 ноября в основном про тайминг первого квартала. Одно из них — отмена встречи, вложение не читается; пропущу его и вернусь отдельно.',
            streaming: true,
          },
          rows: [
            {
              kind: 'step',
              id: 't1',
              icon: 'connection',
              verb: 'Подключение «rbc-mail»: search messages',
              target: 'INBOX',
              status: 'done',
            },
            {
              kind: 'step',
              id: 'n1',
              icon: 'note',
              verb: 'Список получен — 71 непрочитанное письмо.',
              status: 'done',
            },
            {
              kind: 'step',
              id: 't2',
              icon: 'code',
              verb: 'Выполняет код',
              status: 'running',
              statusLabel: 'выполняется',
            },
          ],
        },
      ]}
    />
  ),
}
/** Between two steps with no sentence yet (#1024): the step done last, not a bare «Думает». */
export const RunningStep: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ since: Date.now() - 12_000 }}
      items={[
        { kind: 'user', id: 'u', text: 'Разбери непрочитанную почту', when: '13:34' },
        {
          kind: 'activity',
          id: 'u:activity',
          state: 'running',
          line: 'Работает',
          doing: 'Подключение «rbc-mail»: search messages INBOX',
          progress: { steps: '1 шаг' },
          rows: [
            {
              kind: 'step',
              id: 't1',
              icon: 'connection',
              verb: 'Подключение «rbc-mail»: search messages',
              target: 'INBOX',
              status: 'done',
            },
          ],
        },
      ]}
    />
  ),
}
/** The permission mode in the composer (#760): an icon of its own per mode; a tap opens the settings. */
// #812: while the agent works the message waits for the end of the turn; what waits is above the composer.
/** A cloud chat with a message waiting for the answer's end: the strip, no stand-in bubble. */
export const CloudQueue: Story = {
  render: () => (
    <SessionScreen
      {...base}
      install={{ ...base.install, name: 'Buff Cloud', cloud: true }}
      queued={[{ id: 'q1', text: 'И сократи вдвое', files: 0 }]}
      onQueuedCancel={() => undefined}
      onQueuedSend={() => undefined}
    />
  ),
}

export const RunningWithQueue: Story = {
  render: () => (
    <SessionScreen
      {...base}
      prompt="и проверь мобильную вёрстку"
      queued={[
        { id: 'q1', text: 'После тестов обнови README', files: 0 },
        { id: 'q2', text: '', files: 2 },
      ]}
      onQueuedCancel={() => undefined}
      onQueuedSend={() => undefined}
    />
  ),
}
/** «Now» was pressed (#1297): the message is in the chat, the agent reads it at its next step. */
export const SentIntoTurn: Story = {
  render: () => (
    <SessionScreen
      {...base}
      working={{ since: Date.now() - 42_000 }}
      sent={[
        { id: 'q1', text: 'Проверь ещё и логин', files: 0 },
        { id: 'q2', text: '', files: 2 },
      ]}
      queued={[{ id: 'q3', text: 'После тестов обнови README', files: 0 }]}
      onQueuedCancel={() => undefined}
      onQueuedSend={() => undefined}
    />
  ),
}
export const ModeFullAccess: Story = {
  render: () => <SessionScreen {...base} running={false} mode="full" />,
}
export const ModePlan: Story = {
  render: () => <SessionScreen {...base} running={false} mode="ask" plan />,
}
/** A compaction (#761): the summary for the model opens on a tap; while it runs — shown as it is written. */
export const CompactionRunning: Story = {
  render: () => (
    <SessionScreen
      {...base}
      items={[
        ...timeline.slice(0, 3),
        {
          kind: 'compaction',
          id: 'c9',
          when: '14:40',
          status: 'running',
          summary:
            '## Цель\nЭкспорт отчётов в PDF с кириллицей.\n\n## Сделано\n- генератор на pdfkit',
        },
      ]}
    />
  ),
}
/** A turn's work as one line (#972): finished, stopped, and the newest one at work. */
export const Activity: Story = {
  render: () => {
    const step = (
      id: string,
      icon: StepKind,
      verb: string,
      target: string,
      more: Partial<ActivityStep> = {},
    ): ActivityStep => ({ kind: 'step', id, icon, verb, target, status: 'done', ...more })
    return (
      <SessionScreen
        {...base}
        running
        working={{ since: Date.now() - 42_000 }}
        items={[
          { kind: 'user', id: 'u1', text: 'Почини экспорт PDF', when: '14:02' },
          {
            kind: 'activity',
            id: 'u1:activity',
            state: 'done',
            line: 'Работал 1 мин 12 с · 9 шагов',
            note: 'Думал 14 с · 1 шаг не удался',
            rows: [
              {
                kind: 'thoughts',
                id: 'u1:thoughts',
                label: 'Размышления модели',
                markdown:
                  'Похоже, `fontkit` **не установлен**:\n\n- проверю `package.json`\n- запущу тесты отчётов',
              },
              {
                kind: 'group',
                id: 'g1',
                icon: 'read',
                label: 'Прочитал 4 файла',
                duration: '3 с',
                steps: [
                  step('t1', 'read', 'Прочитал файл', 'src/reports/', { targetTail: 'pdf.ts' }),
                  step('t2', 'read', 'Прочитал файл', 'package.json'),
                ],
              },
              step('t3', 'search', 'Искал', 'fontkit'),
              step('t4', 'shell', 'Выполнил команду', 'bun test src/reports', {
                duration: '8 с',
                status: 'error',
                statusLabel: 'не удалось',
                details: [{ label: 'Результат', text: 'TypeError: fontkit is not a function' }],
              }),
              step('t5', 'shell', 'Выполнил команду', 'bun add fontkit', { duration: '4 с' }),
              step('t6', 'edit', 'Изменил файл', 'src/reports/', { targetTail: 'pdf.ts' }),
            ],
            fold: { from: 2, to: 4, label: 'Ещё 2 шага' },
          },
          {
            kind: 'assistant',
            id: 'a1',
            markdown: 'Не хватало `fontkit`. Поставил, тесты зелёные.',
          },
          { kind: 'user', id: 'u2', text: 'Добавь кириллицу', when: '14:10' },
          {
            kind: 'activity',
            id: 'u2:activity',
            state: 'stopped',
            line: 'Остановлено вами · 9 с · 1 шаг',
            rows: [
              step('t7', 'read', 'Прочитал файл', 'assets/fonts/', { targetTail: 'README.md' }),
            ],
          },
          { kind: 'user', id: 'u3', text: 'Продолжай', when: '14:12' },
          {
            kind: 'activity',
            id: 'u3:activity',
            state: 'running',
            line: 'Работает',
            doing: 'Выполняет bun test src/reports',
            rows: [
              step('t8', 'shell', 'Выполняет команду', 'bun test src/reports', {
                status: 'running',
                statusLabel: 'выполняется',
              }),
            ],
          },
        ]}
      />
    )
  },
}
/** Scrolled up: the floating button brings the latest message back. */
export const ScrolledUp: Story = {
  render: () => <SessionScreen {...base} initialScroll="top" />,
}
export const Idle: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      items={timeline.slice(0, 5)}
      prompt="Теперь добавь кнопку"
      attachments={[
        { id: 'a1', name: 'button.png', size: 184320, kind: 'image', progress: 0.6 },
        { id: 'a2', name: 'spec.pdf', size: 1048576, kind: 'file' },
      ]}
    />
  ),
}
/** The model's to-do list and subagents (#752, #753, #762): cards in the timeline, the working ones behind the composer's icon. */
export const TodoAndSubagents: Story = {
  render: () => (
    <SessionScreen
      {...base}
      items={planning}
      subagents={subagents}
      onOpenSubagent={() => undefined}
    />
  ),
}
/** Subagents at work while a dock waits (#762): a line above the dock opens their list. */
export const SubagentsWithDock: Story = {
  render: () => (
    <SessionScreen
      {...base}
      items={planning}
      subagents={subagents}
      dock={{ kind: 'permission', request: { title: 'bun test', patterns: ['bun test *'] } }}
      onOpenSubagent={() => undefined}
    />
  ),
}
/** A subagent's session opened from its card (#753): read-only, the parent answers. */
export const SubagentReadOnly: Story = {
  render: () => (
    <SessionScreen
      {...base}
      session={{ ...base.session, title: 'Найти, как в проекте формируются PDF' }}
      items={planning.slice(0, 1)}
      readOnly
      running={false}
    />
  ),
}
/** The model refused a request with files (#757): analyse them with code, switch the model or go on without them. */
export const FilesRefused: Story = {
  render: () => (
    <SessionScreen {...base} running={false} items={filesRefused} onFileChoice={() => undefined} />
  ),
}
/** The model is unreachable (#929): the error in words, its original text folded under the details. */
export const ModelUnreachable: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      items={modelUnreachable}
      goal={{
        line: 'Цель · итерация 3 · идёт: сними полное видео переключения передач',
        status: 'active',
        reason:
          'litellm недоступен: не удаётся подключиться к его адресу. Проверьте, что сервер провайдера запущен и адрес верный, затем повторите.',
      }}
    />
  ),
}
/** #1020: a long check comment takes two lines; a tap shows it whole. */
export const GoalLongComment: Story = {
  render: () => (
    <SessionScreen
      {...base}
      goal={{
        line: 'Цель · итерация 4 · идёт: Изучи проект code.buff.systems',
        text: 'Изучи проект code.buff.systems',
        status: 'active',
        reason:
          'План, бюджет, A4-презентация, модель, совет 10 предпринимателей и условный PASS ревьюера есть, но цель «самый популярный аналог ChatGPT/Claude в РФ» не достигнута: финальная модель — 1,05 млн пользователей и 90 тыс. MAU в образовательной нише, а не лидерство по рынку в целом; M24 на 5 млн users остаётся видением, а не просчитанным планом.',
      }}
    />
  ),
}
export const Empty: Story = {
  render: () => <SessionScreen {...base} running={false} items={[]} changes={[]} />,
}
export const Loading: Story = {
  render: () => <SessionScreen {...base} running={false} items={[]} loading view="changes" />,
}
export const PermissionDock: Story = {
  render: () => <SessionScreen {...base} dock={{ kind: 'permission', request: permission }} />,
}
export const PermissionSubagentEdit: Story = {
  render: () => <SessionScreen {...base} dock={{ kind: 'permission', request: permissionEdit }} />,
}
export const QuestionDock: Story = {
  render: () => <SessionScreen {...base} dock={{ kind: 'question', questions, index: 0 }} />,
}
/** #1240: вопрос свёрнут в строку — видно всё, что агент написал перед ним. */
export const QuestionFolded: Story = {
  ...QuestionDock,
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLElement>('[aria-label="Свернуть и читать чат"]')?.click()
  },
}
/** #1236: на последний вопрос ответили — карточка говорит, что ответ отправляется. */
export const AnswerSending: Story = {
  render: () => (
    <SessionScreen {...base} dock={{ kind: 'question', questions, index: 1 }} dockSending />
  ),
}
/** #1157: вопрос о длинном чате после перерыва — два ответа ядра и «больше не спрашивать». */
const longChat = {
  text: 'Этот разговор длинный, а вы давно в него не писали. Продолжение обойдётся дороже обычного: помощнику придётся заново прочитать весь разговор. Можно сначала сократить разговор до краткого пересказа — так продолжение будет дешевле, но мелкие подробности из начала могут потеряться.',
  options: [
    { value: 'compress', label: 'Сократить и продолжить' },
    { value: 'continue', label: 'Продолжить как есть' },
  ],
}
export const LongChatQuestion: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      dock={{ kind: 'question', questions: [longChat], index: 0, longChat: true }}
    />
  ),
}
/** #935: вопрос длиннее экрана — заголовок и кнопки на месте, содержимое прокручивается. */
export const QuestionLong: Story = {
  render: () => (
    <SessionScreen
      {...base}
      dock={{
        kind: 'question',
        index: 0,
        questions: [
          {
            text: 'Цифры итогов — на каких цифрах строить итоги? В срезе было: 178 релизов, 1.4 млрд токенов, 194 заявки → 159 в проде, +95k строк, 1955 тестов, медиана 20 минут. Вы сказали про 228 задач — считать ли это финальным числом доведённых задач (поправьте в поле, если это другое), или у вас есть финальная статистика?',
            options: [
              {
                value: 'a',
                label: 'Хватит статейных + 228 (рекомендуется)',
                hint: 'Итоги строю на числах из двух статей, 228 — финальная точка; остальное — качественные выводы и аберрации между срезом и финалом',
              },
              {
                value: 'b',
                label: 'Пришлю финальные метрики',
                hint: 'Напишу финальную статистику сам в свободном ответе или следующим сообщением',
              },
              {
                value: 'c',
                label: 'Минимум цифр',
                hint: 'Только качественные выводы, числа — по минимуму и с оговорками',
              },
            ],
          },
          { text: 'Каким должен быть тон статьи?', options: [] },
        ],
      }}
    />
  ),
}
export const QuestionMultiple: Story = {
  render: () => <SessionScreen {...base} dock={{ kind: 'question', questions, index: 1 }} />,
}
export const McpDock: Story = {
  render: () => (
    <SessionScreen
      {...base}
      dock={{
        kind: 'mcp',
        request: {
          server: 'buff-knowledge',
          message:
            'Добавить запись в базу знаний?\n\n> fontkit должен быть в `dependencies`, иначе тесты в production падают.',
          fields: [
            { key: 'title', kind: 'text', label: 'Заголовок', hint: 'Коротко, как правило' },
            { key: 'shared', kind: 'switch', label: 'Для всей организации' },
          ],
        },
      }}
    />
  ),
}
/** Форма режима «Настройка» (#765): секрет скрыт, свои варианты — списком, ссылка открывается. */
export const SetupFormDock: Story = {
  render: () => (
    <SessionScreen
      {...base}
      dock={{
        kind: 'mcp',
        request: {
          server: 'Подключение почты',
          message: 'Нужно, чтобы читать письма.',
          fields: [
            { key: 'host', kind: 'text', label: 'Адрес сервера', hint: 'Из настроек почты' },
            { key: 'password', kind: 'secret', label: 'Пароль' },
            {
              key: 'folders',
              kind: 'multi',
              label: 'Какие папки',
              options: [
                { value: 'inbox', label: 'Входящие' },
                { value: 'sent', label: 'Отправленные' },
              ],
              custom: true,
            },
            {
              key: 'proto',
              kind: 'select',
              label: 'Протокол',
              options: [{ value: 'a', label: 'Обычный' }],
              custom: true,
            },
            {
              key: 'open',
              kind: 'link',
              label: 'Разрешить доступ',
              url: 'https://example.com/allow',
            },
          ],
        },
      }}
    />
  ),
}
export const WebSearchDock: Story = {
  render: () => (
    <SessionScreen
      {...base}
      dock={{
        kind: 'websearch',
        request: {
          providers: [
            { id: 'tavily', name: 'Tavily' },
            { id: 'brave', name: 'Brave' },
          ],
        },
      }}
    />
  ),
}
export const TrustStripShown: Story = {
  render: () => <SessionScreen {...base} trust={trust} />,
}
export const SlashAutocomplete: Story = {
  render: () => <SessionScreen {...base} running={false} prompt="/re" slashQuery="/re" />,
}
export const Offline: Story = {
  render: () => <SessionScreen {...base} status={offline} running={false} />,
}

/** What a step was given, while it runs and after (#903): under its row, opened by a press. */
export const CallsWhole: Story = {
  render: () => (
    <SessionScreen
      {...base}
      onShowAll={() => {}}
      items={[
        { kind: 'user', id: 'u', text: 'Проверь зазоры', when: '09:40' },
        {
          kind: 'activity',
          id: 'u:activity',
          state: 'running',
          line: 'Работает',
          doing: 'Выполняет код',
          rows: [
            {
              kind: 'thoughts',
              id: 'u:thoughts',
              label: 'Размышления модели',
              markdown: 'Сначала измерю зазор между ControlCrossbar и ShiftCarriage, потом…',
              cut: 'm1:r0',
            },
            {
              kind: 'step',
              id: 't1',
              icon: 'code',
              verb: 'Выполнил код',
              status: 'done',
              details: [
                {
                  label: 'Параметры',
                  text: "code:\nconst q = await tools.solidcraft.execute({ command: 'inspect.interference' })\nreturn q",
                },
                { label: 'Результат', text: '{\n  "count": 1\n}' },
              ],
            },
            {
              kind: 'step',
              id: 't2',
              icon: 'code',
              verb: 'Выполняет код',
              status: 'running',
              statusLabel: 'выполняется',
              details: [
                {
                  label: 'Параметры',
                  text: 'code:\nreturn await tools.solidcraft.inspect_design({ measure: true })',
                },
              ],
            },
          ],
        },
      ]}
    />
  ),
}
/**
 * The model's sheet from an open chat (#1101): the composer sits in the chat's bottom strip, the
 * sheet rises over the whole screen with the machine's models in it.
 */
export const ModelSheetOpen: Story = {
  render: () => (
    <SessionScreen
      {...base}
      running={false}
      modelId="litellm/flash"
      models={[
        { id: 'litellm/flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
        { id: 'litellm/kimi', name: 'kimi-k3', hint: 'litellm' },
        { id: 'litellm/glm', name: 'glm-5', hint: 'litellm' },
      ]}
      onPickModel={() => {}}
      variants={['low', 'high']}
      variant="high"
      onPickVariant={() => {}}
      onDetails={() => {}}
    />
  ),
}
