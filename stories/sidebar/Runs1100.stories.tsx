import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Folder, History } from 'lucide-react'
import {
  AssistantMessage,
  ChatRow,
  RunCard,
  RunGroupRow,
  UserMessage,
} from '../../src/react/index.ts'
import { foldRuns, isRunGroup, runWords, type SidebarChat } from '../../src/shared/sidebar/menu.ts'
import { appFrame } from '../chat/frame.tsx'
import { AUTOMATION_NOTES, CHATS, NOW, STATE_WORDS, runsWords } from './fixtures.ts'

/**
 * #1100 beyond the sidebar: a project's page lists an automation's runs as the one row the
 * sidebar shows, and a run's chat opens with the head that says which automation, which run, the
 * runs before and after it — and what the run was refused while nobody was there to answer.
 */
const meta = {
  title: 'Sidebar/Automation runs 1100',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const stay = (e: { preventDefault(): void }) => e.preventDefault()
const day = (at: number) =>
  new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short' }).format(at)

function Runs({ chats }: { chats: SidebarChat[] }) {
  const [open, setOpen] = useState<string[]>([])
  return (
    <>
      {foldRuns(chats)
        .sort((a, b) => b.changedAt - a.changedAt)
        .map((entry) =>
          isRunGroup(entry) ? (
            <RunGroupRow
              key={entry.id}
              title={entry.title}
              hint={[
                runsWords(entry.runs.length),
                runWords(entry.changedAt, NOW, 'ru'),
                AUTOMATION_NOTES[entry.id] === 'deleted' && 'удалена',
              ]
                .filter(Boolean)
                .join(' · ')}
              {...(entry.state ? { state: entry.state } : {})}
              {...(entry.state && entry.state !== 'done'
                ? { stateLabel: STATE_WORDS[entry.state] }
                : {})}
              open={open.includes(entry.id)}
              onOpenChange={(next) =>
                setOpen((ids) => (next ? [...ids, entry.id] : ids.filter((id) => id !== entry.id)))
              }
              toggleLabel={`Запуски: ${entry.title}`}
              runs={
                <>
                  {entry.runs.map((run) => (
                    <ChatRow
                      key={run.id}
                      title={runWords(run.changedAt, NOW, 'ru')}
                      {...(run.state ? { state: run.state } : {})}
                    >
                      <a href={`#/c/${run.id}`} onClick={stay} />
                    </ChatRow>
                  ))}
                  <ChatRow title="Все запуски" mark={<History aria-hidden />}>
                    <a href="#/automations" onClick={stay} />
                  </ChatRow>
                </>
              }
            >
              <a href={`#/c/${entry.runs[0]?.id}`} onClick={stay} />
            </RunGroupRow>
          ) : (
            <ChatRow key={entry.id} title={entry.title} hint={day(entry.changedAt)}>
              <a href={`#/c/${entry.id}`} onClick={stay} />
            </ChatRow>
          ),
        )}
    </>
  )
}

/** The web's project page (the window's project home lists the same rows): its chats, folded. */
export const ProjectPage: Story = {
  render: () => (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Folder aria-hidden style={{ width: 24, height: 24, color: 'var(--primary)' }} />
        <h1 className="ui-title ui-title--lg">Сайт кофейни</h1>
      </div>
      <p className="ui-note">6 чатов · папка ~/projects/coffee-site</p>
      <nav
        aria-label="Чаты проекта"
        style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 24 }}
      >
        <Runs chats={CHATS.filter((c) => c.project === 'site')} />
      </nav>
    </div>
  ),
}

const card = (denied: string[] = []) => (
  <RunCard
    eyebrow="Автоматизация"
    title="Утренний разбор почты"
    facts="Запуск сегодня, 09:00 · Ежедневно в 09:00"
    onPrevious={() => {}}
    previousLabel="Предыдущий"
    nextLabel="Следующий"
    onAllRuns={() => {}}
    allRunsLabel="Все запуски"
    denied={denied}
    deniedLabel={`Отклонено без вас: ${denied.length}`}
  />
)

function RunChat({ head }: { head: React.ReactNode }) {
  return (
    <div
      style={{
        maxWidth: 760,
        margin: '0 auto',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {head}
      <UserMessage text="Разбери входящие за ночь: важное — списком, остальное — одной строкой." />
      <AssistantMessage>
        <p>
          За ночь пришло 14 писем. Важное: счёт от хостинга до 10 декабря, вопрос арендодателя о
          встрече.
        </p>
      </AssistantMessage>
    </div>
  )
}

/** A run's chat: the head over its first message — the newest run, so «Следующий» is off. */
export const RunChatHead: Story = { render: () => <RunChat head={card()} /> }
/**
 * The run asked for access and nobody was there: refused, the model went on; the head says so,
 * a press shows what.
 */
export const RunChatDenied: Story = {
  render: () => (
    <RunChat
      head={card([
        'Чтение ~/.config/mail/credentials — вне проекта',
        'Команда: curl -X POST https://api.example.com/archive',
      ])}
    />
  ),
}
/** A deleted automation's run: no history page to go to. */
export const RunChatDeleted: Story = {
  render: () => (
    <RunChat
      head={
        <RunCard
          eyebrow="Автоматизация"
          title="Сводка новостей конкурентов"
          facts="Запуск 25 нояб., 15:00 · удалена"
          onNext={() => {}}
          previousLabel="Предыдущий"
          nextLabel="Следующий"
          allRunsLabel="Все запуски"
        />
      }
    />
  ),
}
