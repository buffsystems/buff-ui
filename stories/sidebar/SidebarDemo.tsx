// The one sidebar of the stories (#1066): the web's and the window's, drawn from the shared model.
import { useState, type ReactNode } from 'react'
import {
  CalendarClock,
  CircleUser,
  Clock,
  Ellipsis,
  Folder,
  FolderOpen,
  GalleryVerticalEnd,
  PanelLeft,
  PanelLeftClose,
  History,
  Info,
  Pin,
  Plus,
  Search,
  Settings,
  Smartphone,
  SquarePen,
  Trash2,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import {
  AppShell,
  Button,
  ChatIconFilter,
  ChatRow,
  Crumbs,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Kbd,
  Nav,
  NavItem,
  RunGroupRow,
  Segmented,
  SidebarBrand,
  SidebarDate,
  SidebarFrame,
  SidebarGroup,
  SidebarRail,
  SidebarSection,
  Tooltip,
  UsageMeter,
  useLayoutMode,
} from '../../src/react/index.ts'
import {
  foldRuns,
  groupChats,
  hasAccountPlate,
  isRunGroup,
  runWords,
  type RunGroup,
  sidebarItems,
  sidebarLists,
  chatIconKey,
  usedChatIcons,
  type ChatsView,
  type SidebarChat,
  type SidebarItem,
  type SidebarSurface,
} from '../../src/shared/sidebar/menu.ts'
import { Mark } from '../chat/frame.tsx'
import {
  AUTOMATION_NOTES,
  CHATS as STOCK,
  DAY_WORDS,
  ITEM_KEYS,
  ITEM_WORDS,
  NOW,
  PROJECTS,
  SCHEDULES,
  STATE_WORDS,
  WORDS as w,
  runsWords,
  timeWords,
} from './fixtures.ts'

const ICONS: Record<SidebarItem, LucideIcon> = {
  search: Search,
  automations: CalendarClock,
  workflows: Workflow,
  results: GalleryVerticalEnd,
  files: FolderOpen,
  phone: Smartphone,
  settings: Settings,
  newChat: SquarePen,
}

const stay = (e: { preventDefault(): void }) => e.preventDefault()

function Row({ chat, current }: { chat: SidebarChat; current?: boolean }) {
  return (
    <ChatRow
      title={chat.title}
      current={current}
      {...(chat.icon ? { icon: chat.icon } : {})}
      {...(chat.unread ? { unread: chat.unread } : {})}
      {...(chat.pinned && chat.state === 'done'
        ? { mark: <Pin aria-hidden /> }
        : chat.scheduled && chat.state === 'done'
          ? { mark: <Clock aria-hidden /> }
          : {})}
      {...(chat.state ? { state: chat.state } : {})}
      {...(chat.state && chat.state !== 'done' ? { stateLabel: STATE_WORDS[chat.state] } : {})}
      {...(chat.backgroundTasks ? { backgroundTasks: chat.backgroundTasks } : {})}
      {...(chat.scheduled ? { hint: SCHEDULES[chat.id] } : { time: timeWords(chat.changedAt) })}
      menu={<IconButton icon={Ellipsis} aria-label={w.chatActions} size="sm" variant="ghost" />}
    >
      <a href={`#/c/${chat.id}`} onClick={stay} />
    </ChatRow>
  )
}

/** #1100: an automation's runs as one row; the stories open the ones named in `opened`. */
function Runs({ group, opened }: { group: RunGroup<SidebarChat>; opened?: readonly string[] }) {
  const [open, setOpen] = useState(opened?.includes(group.id) ?? false)
  const note = AUTOMATION_NOTES[group.id]
  return (
    <RunGroupRow
      title={group.title}
      hint={[runsWords(group.runs.length), note && w[note]].filter(Boolean).join(' · ')}
      {...(group.state ? { state: group.state } : {})}
      {...(group.state && group.state !== 'done' ? { stateLabel: STATE_WORDS[group.state] } : {})}
      time={timeWords(group.changedAt)}
      open={open}
      onOpenChange={setOpen}
      toggleLabel={`${w.runsOf}: ${group.title}`}
      runs={
        <>
          {group.runs.map((run) => (
            <ChatRow
              key={run.id}
              title={runWords(run.changedAt, NOW, 'ru')}
              {...(run.state ? { state: run.state } : {})}
              {...(run.state && run.state !== 'done' ? { stateLabel: STATE_WORDS[run.state] } : {})}
            >
              <a href={`#/c/${run.id}`} onClick={stay} />
            </ChatRow>
          ))}
          {note !== 'deleted' && (
            <ChatRow title={w.allRuns} mark={<History aria-hidden />}>
              <a href={`#/automations/${group.id}`} onClick={stay} />
            </ChatRow>
          )}
        </>
      }
    >
      <a href={`#/c/${group.runs[0]?.id}`} onClick={stay} />
    </RunGroupRow>
  )
}

const entry = (
  e: SidebarChat | RunGroup<SidebarChat>,
  opened?: readonly string[],
  current?: boolean,
) =>
  isRunGroup(e) ? (
    <Runs key={`runs-${e.id}`} group={e} opened={opened} />
  ) : (
    <Row key={e.id} chat={e} current={current && e.id === 'c1'} />
  )

function Projects({
  chats: CHATS,
  opened: openedAtStart,
  menuOf,
  runsOpen,
}: {
  chats: readonly SidebarChat[]
  runsOpen?: readonly string[]
  opened: string | null
  /** The project whose «⋯» menu is open. */
  menuOf?: string
}) {
  const [opened, setOpened] = useState(openedAtStart)
  return (
    <SidebarGroup
      title={w.projects}
      action={
        <Tooltip content={w.newProject}>
          <IconButton icon={Plus} aria-label={w.newProject} size="sm" />
        </Tooltip>
      }
    >
      {PROJECTS.map((project) => (
        <SidebarGroup
          key={project.id}
          nested
          title={project.name}
          icon={opened === project.id ? <FolderOpen aria-hidden /> : <Folder aria-hidden />}
          open={opened === project.id}
          // One press opens the project, the next one folds it.
          onOpenChange={(open) => setOpened(open ? project.id : null)}
          action={
            <>
              <Tooltip content={w.newInProject}>
                <IconButton icon={Plus} aria-label={w.newInProject} size="sm" />
              </Tooltip>
              {/* «⋯» of a project: its page (the chats, the instructions, the name, the files) and
                  its removal. */}
              <DropdownMenu defaultOpen={menuOf === project.id} modal={false}>
                <DropdownMenuTrigger asChild>
                  <IconButton icon={Ellipsis} aria-label={w.projectActions} size="sm" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem>
                    <Info aria-hidden />
                    {w.details}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <Trash2 aria-hidden />
                    {w.remove}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
        >
          {foldRuns(CHATS.filter((c) => c.project === project.id && !c.pinned))
            .sort((a, b) => b.changedAt - a.changedAt)
            .map((c) => entry(c, runsOpen, true))}
        </SidebarGroup>
      ))}
    </SidebarGroup>
  )
}

function Pinned({ chats }: { chats: readonly SidebarChat[] }) {
  const { pinned } = groupChats(chats, NOW)
  if (!pinned.length) return null
  return (
    <SidebarGroup title={w.pinned}>
      {pinned.map((c) => (
        <Row key={c.id} chat={c} />
      ))}
    </SidebarGroup>
  )
}

function Chats({
  chats: CHATS,
  view,
  opened,
}: {
  chats: readonly SidebarChat[]
  view: ChatsView
  opened?: readonly string[]
}) {
  // Under the projects the list holds the chats outside them; alone it holds every chat. The runs
  // of an automation fold into one row (#1100).
  const groups = groupChats(
    foldRuns(view === 'projects' ? CHATS.filter((c) => !c.project) : CHATS),
    NOW,
  )
  const day = (label: string, chats: (SidebarChat | RunGroup<SidebarChat>)[]) =>
    chats.length > 0 && (
      <div key={label} role="group" aria-label={label} className="ui-side-group__body">
        <SidebarDate>{label}</SidebarDate>
        {chats.map((c) => entry(c, opened, view === 'recents'))}
      </div>
    )
  return (
    <SidebarGroup title={w.chats}>
      {day(w.scheduled, groups.scheduled)}
      {groups.days.map((g) => day(DAY_WORDS[g.day], g.chats))}
      {view === 'recents' && (
        <div style={{ padding: '4px 10px 8px' }}>
          <Button variant="ghost" size="sm">
            {w.more}
          </Button>
        </div>
      )}
    </SidebarGroup>
  )
}

function Sidebar({
  chats,
  iconFilter,
  iconsOpen,
  surface,
  view: viewAtStart,
  current,
  menuOf,
  runsOpen,
  onCollapse,
}: {
  chats: readonly SidebarChat[]
  iconFilter?: string
  iconsOpen?: boolean
  surface: SidebarSurface
  view: ChatsView
  runsOpen?: readonly string[]
  /** The page on screen, where it is one of the menu's. */
  current?: SidebarItem
  menuOf?: string
  onCollapse: () => void
}) {
  const [view, setView] = useState(viewAtStart)
  const [icon, setIcon] = useState<string | null>(iconFilter ?? null)
  const found = icon ? chats.filter((c) => c.icon && chatIconKey(c.icon) === icon) : null
  return (
    <SidebarFrame
      brand={
        // The mark is a button: it opens a new chat, on every client.
        <Tooltip content={w.newChatHint} side="bottom">
          <a href="#new" onClick={stay} aria-label={`${w.brand}: ${w.newChatHint}`}>
            <SidebarBrand mark={<Mark />}>{w.brand}</SidebarBrand>
          </a>
        </Tooltip>
      }
      action={
        <Tooltip content={w.collapse} side="bottom">
          <IconButton
            icon={PanelLeftClose}
            aria-label={w.collapse}
            size="sm"
            onClick={onCollapse}
          />
        </Tooltip>
      }
      footer={
        hasAccountPlate(surface) && (
          <Nav label={w.account} density="pointer">
            <UsageMeter value={82} tone="warn" label={w.usage} figure="82 %" />
            {/* A press on the plate opens the settings. */}
            <NavItem icon={CircleUser} end={<Settings aria-label={w.toSettings} />}>
              {w.account}
            </NavItem>
          </Nav>
        )
      }
    >
      <SidebarSection>
        <Nav label={w.menu} density="pointer">
          {sidebarItems(surface).map((item) => (
            <NavItem
              key={item}
              icon={ICONS[item]}
              current={item === current}
              end={ITEM_KEYS[item]?.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            >
              {ITEM_WORDS[item]}
            </NavItem>
          ))}
        </Nav>
      </SidebarSection>
      <SidebarSection inset>
        <div className="ui-side-view">
          <Segmented
            className="ui-segmented--track"
            label={w.view}
            value={view}
            onChange={setView}
            options={[
              { id: 'projects', label: w.projects },
              { id: 'recents', label: w.recents },
            ]}
          />
          <ChatIconFilter
            used={usedChatIcons(chats)}
            value={icon}
            onChange={setIcon}
            defaultOpen={iconsOpen}
          />
        </div>
      </SidebarSection>
      {found && (
        <SidebarGroup title={`Чаты с иконкой · ${found.length}`}>
          {found.map((c) => (
            <Row key={c.id} chat={c} />
          ))}
        </SidebarGroup>
      )}
      {!found &&
        sidebarLists(view).map((list) =>
          list === 'pinned' ? (
            <Pinned key={list} chats={chats} />
          ) : list === 'projects' ? (
            <Projects chats={chats} key={list} opened="site" menuOf={menuOf} runsOpen={runsOpen} />
          ) : (
            <Chats chats={chats} key={list} view={view} opened={runsOpen} />
          ),
        )}
    </SidebarFrame>
  )
}

function Rail({ surface, onExpand }: { surface: SidebarSurface; onExpand: () => void }) {
  return (
    <SidebarRail
      label={w.menu}
      end={
        hasAccountPlate(surface) && (
          <>
            <UsageMeter rail value={82} tone="warn" label={w.usage} figure="82 %" />
            <IconButton icon={CircleUser} aria-label={w.account} />
          </>
        )
      }
    >
      <Tooltip content={w.newChatHint} side="right">
        <a href="#new" onClick={stay} aria-label={`${w.brand}: ${w.newChatHint}`}>
          <Mark />
        </a>
      </Tooltip>
      <Tooltip content={w.expand} side="right">
        <IconButton icon={PanelLeft} aria-label={w.expand} onClick={onExpand} />
      </Tooltip>
      {sidebarItems(surface).map((item) => (
        <Tooltip key={item} content={ITEM_WORDS[item]} side="right">
          <IconButton icon={ICONS[item]} aria-label={ITEM_WORDS[item]} />
        </Tooltip>
      ))}
    </SidebarRail>
  )
}

export function SidebarDemo({
  chats = STOCK,
  iconFilter,
  iconsOpen,
  surface,
  view,
  open: openAtStart = true,
  current,
  menuOf,
  runsOpen,
  children,
}: {
  chats?: readonly SidebarChat[]
  /** #1241: the icon looked for; the panel of icons open. */
  iconFilter?: string
  iconsOpen?: boolean
  surface: SidebarSurface
  view: ChatsView
  /** #1100: the automations whose runs are unfolded. */
  runsOpen?: readonly string[]
  open?: boolean
  current?: SidebarItem
  menuOf?: string
  /** The page beside the sidebar; absent — a chat's breadcrumbs. */
  children?: ReactNode
}) {
  const mode = useLayoutMode()
  const [open, setOpen] = useState(openAtStart)
  const [width, setWidth] = useState(300)
  return (
    <AppShell
      mode={mode}
      sidebar={
        <Sidebar
          chats={chats}
          iconFilter={iconFilter}
          iconsOpen={iconsOpen}
          surface={surface}
          view={view}
          current={current}
          menuOf={menuOf}
          runsOpen={runsOpen}
          onCollapse={() => setOpen(false)}
        />
      }
      rail={<Rail surface={surface} onExpand={() => setOpen(true)} />}
      sidebarOpen={open}
      onSidebarOpenChange={setOpen}
      sidebarWidth={width}
      onSidebarResize={setWidth}
      sidebarLabel={w.menu}
      sidebarResizeLabel={w.menu}
    >
      {children ?? (
        <>
          {/* The chat's place in its project, over the chat: «Проект › Чат». */}
          <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
            <Crumbs
              label="Путь"
              steps={[
                <a key="p" href="#/p/site" onClick={stay}>
                  <Folder aria-hidden />
                  Сайт кофейни
                </a>,
              ]}
              current="Меню на осень"
            />
          </div>
        </>
      )}
    </AppShell>
  )
}
