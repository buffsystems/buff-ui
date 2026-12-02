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
  groupChats,
  hasAccountPlate,
  sidebarItems,
  sidebarLists,
  type ChatsView,
  type SidebarChat,
  type SidebarItem,
  type SidebarSurface,
} from '../../src/shared/sidebar/menu.ts'
import { Mark } from '../chat/frame.tsx'
import {
  CHATS,
  DAY_WORDS,
  ITEM_KEYS,
  ITEM_WORDS,
  NOW,
  PROJECTS,
  STATE_WORDS,
  WORDS as w,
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
      {...(chat.pinned
        ? { mark: <Pin aria-hidden /> }
        : chat.scheduled && chat.state === 'done'
          ? { mark: <Clock aria-hidden /> }
          : {})}
      {...(chat.state ? { state: chat.state } : {})}
      {...(chat.state && chat.state !== 'done' ? { stateLabel: STATE_WORDS[chat.state] } : {})}
      time={timeWords(chat.changedAt)}
      menu={<IconButton icon={Ellipsis} aria-label={w.chatActions} size="sm" variant="ghost" />}
    >
      <a href={`#/c/${chat.id}`} onClick={stay} />
    </ChatRow>
  )
}

function Projects({
  opened: openedAtStart,
  menuOf,
}: {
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
          {CHATS.filter((c) => c.project === project.id).map((c) => (
            <Row key={c.id} chat={c} current={c.id === 'c1'} />
          ))}
        </SidebarGroup>
      ))}
    </SidebarGroup>
  )
}

function Chats({ view }: { view: ChatsView }) {
  // Under the projects the list holds the chats outside them; alone it holds every chat.
  const groups = groupChats(view === 'projects' ? CHATS.filter((c) => !c.project) : CHATS, NOW)
  const day = (label: string, chats: SidebarChat[]) =>
    chats.length > 0 && (
      <div key={label} role="group" aria-label={label} className="ui-side-group__body">
        <SidebarDate>{label}</SidebarDate>
        {chats.map((c) => (
          <Row key={c.id} chat={c} current={view === 'recents' && c.id === 'c1'} />
        ))}
      </div>
    )
  return (
    <SidebarGroup title={w.chats}>
      {day(w.pinned, groups.pinned)}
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
  surface,
  view: viewAtStart,
  current,
  menuOf,
  onCollapse,
}: {
  surface: SidebarSurface
  view: ChatsView
  /** The page on screen, where it is one of the menu's. */
  current?: SidebarItem
  menuOf?: string
  onCollapse: () => void
}) {
  const [view, setView] = useState(viewAtStart)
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
      </SidebarSection>
      {sidebarLists(view).map((list) =>
        list === 'projects' ? (
          <Projects key={list} opened="site" menuOf={menuOf} />
        ) : (
          <Chats key={list} view={view} />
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
  surface,
  view,
  open: openAtStart = true,
  current,
  menuOf,
  children,
}: {
  surface: SidebarSurface
  view: ChatsView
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
          surface={surface}
          view={view}
          current={current}
          menuOf={menuOf}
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
