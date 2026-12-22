// The signed-in sidebar's lists on fixtures (#969): the same parts the web client puts
// together — a project that opens its chats, the chats by date, the usage row, the account.
import { useState } from 'react'
import { Ellipsis, Folder, GitBranch, Pin, Plus } from 'lucide-react'
import {
  ChatRow,
  IconButton,
  SidebarDate,
  SidebarGroup,
  Tooltip,
  UsageMeter,
  useLocale,
  type ChatRowStatus,
} from '../../src/react/index.ts'
import { useChatWords } from './frame.tsx'
import { chatFixtures, projectFixtures } from './words.ts'

const stay = (e: { preventDefault(): void }) => e.preventDefault()

export function RowMenu() {
  const w = useChatWords()
  return <IconButton icon={Ellipsis} aria-label={w.chatActions} size="sm" variant="ghost" />
}

/** «Проекты» and «Чаты» as the sidebar lists them; `editing` puts one row in rename. */
export function SidebarLists({ editing = false }: { editing?: boolean }) {
  const w = useChatWords()
  const locale = useLocale()
  const chats = chatFixtures(locale)
  const [projects, setProjects] = useState(true)
  const [opened, setOpened] = useState<string | null>('p1')
  const states: Record<string, ChatRowStatus | undefined> = {
    c2: 'running',
    c3: 'waiting',
    c4: 'unread',
    c5: 'background',
  }
  const said: Record<ChatRowStatus, string> = {
    running: w.running,
    waiting: w.waitingYou,
    background: w.waitsTask,
    unread: w.unread,
  }
  const dated = [
    ['today', w.today],
    ['yesterday', w.yesterday],
    ['earlier', w.earlier],
  ] as const
  return (
    <>
      <SidebarGroup
        title={w.projects}
        open={projects}
        onOpenChange={setProjects}
        action={
          <Tooltip content={w.newProject}>
            <IconButton icon={Plus} aria-label={w.newProject} size="sm" />
          </Tooltip>
        }
      >
        {projectFixtures(locale).map((p) => (
          <SidebarGroup
            key={p.id}
            nested
            title={p.name}
            icon={<Folder aria-hidden />}
            open={opened === p.id}
            onOpenChange={(open) => setOpened(open ? p.id : null)}
          >
            <ChatRow title={chats[6]!.title} menu={<RowMenu />}>
              <a href="#/c/c7" onClick={stay} />
            </ChatRow>
            <ChatRow title={chats[7]!.title} menu={<RowMenu />}>
              <a href="#/c/c8" onClick={stay} />
            </ChatRow>
          </SidebarGroup>
        ))}
      </SidebarGroup>
      <SidebarGroup title={w.chats}>
        <SidebarDate>{w.pinned}</SidebarDate>
        <ChatRow
          title={chats[4]!.title}
          status={states.c5}
          statusLabel={w.waitsTask}
          mark={<Pin aria-hidden />}
          menu={<RowMenu />}
        >
          <a href="#/c/c5" onClick={stay} />
        </ChatRow>
        {dated.map(([id, label]) => (
          <div key={id} role="group" aria-label={label} className="ui-side-group__body">
            <SidebarDate>{label}</SidebarDate>
            {chats
              .filter((c) => c.group === id && c.id !== 'c5' && c.id !== 'c7' && c.id !== 'c8')
              .map((c) => (
                <ChatRow
                  key={c.id}
                  title={c.title}
                  current={c.id === 'c1'}
                  status={states[c.id]}
                  statusLabel={states[c.id] && said[states[c.id]!]}
                  mark={c.id === 'c6' ? <GitBranch aria-hidden /> : undefined}
                  hint={c.id === 'c6' ? w.branchOf : undefined}
                  editing={editing && c.id === 'c3'}
                  renameLabel={w.chatName}
                  menu={<RowMenu />}
                >
                  <a href={`#/c/${c.id}`} onClick={stay} />
                </ChatRow>
              ))}
          </div>
        ))}
      </SidebarGroup>
    </>
  )
}

/** The usage row over the account row, as the footer shows it. */
export function SidebarUsage({ rail = false }: { rail?: boolean }) {
  const w = useChatWords()
  return <UsageMeter rail={rail} value={82} tone="warn" label={w.usage5h} figure="82 %" />
}
