// The shell of the chat stories (#969): the sidebar, the rail, the top bar and the panel put
// together the way the web client does, on fixtures. Shared by the Shell and Settings stories.
import { useState, type ReactNode } from 'react'
import {
  CircleUser,
  Ellipsis,
  FolderOpen,
  GalleryVerticalEnd,
  LogIn,
  Menu,
  PanelLeft,
  PanelLeftClose,
  Search,
  SquarePen,
} from 'lucide-react'
import {
  AppShell,
  Button,
  IconButton,
  Kbd,
  LanguageToggle,
  Nav,
  NavItem,
  SidebarBrand,
  SidebarFrame,
  SidebarNote,
  SidebarRail,
  SidebarSection,
  SidePanel,
  Tabs,
  ThemeToggle,
  Tooltip,
  TopBar,
  useLayoutMode,
  EmptyState,
} from '../../src/react/index.ts'
import { Mark, useChatWords } from './frame.tsx'
import { PanelFiles, PanelPreview, type PanelView } from './PanelParts.tsx'
import { SidebarLists, SidebarUsage } from './SidebarParts.tsx'

const noop = () => {}

function Brand() {
  const w = useChatWords()
  return (
    <a href="#home" onClick={(e) => e.preventDefault()}>
      <SidebarBrand mark={<Mark />}>{w.brand}</SidebarBrand>
    </a>
  )
}

function SignedOutSidebar({
  action,
}: {
  action: ReactNode
  editing?: boolean
  footerTop?: ReactNode
  usageEnd?: ReactNode
  noUsage?: boolean
}) {
  const w = useChatWords()
  return (
    <SidebarFrame
      brand={<Brand />}
      action={action}
      footer={
        <div className="sb-row" style={{ justifyContent: 'flex-end', gap: 4 }}>
          <ThemeToggle />
          <LanguageToggle choice="system" onChange={noop} />
        </div>
      }
    >
      <SidebarSection>
        <Nav label={w.sidebar} density="pointer">
          <NavItem icon={SquarePen} current>
            {w.newChat}
          </NavItem>
        </Nav>
      </SidebarSection>
      <SidebarSection>
        <SidebarNote>{w.signInNote}</SidebarNote>
        <div style={{ padding: '4px 10px' }}>
          <Button variant="primary" leadingIcon={LogIn} style={{ width: '100%' }}>
            {w.signIn}
          </Button>
        </div>
      </SidebarSection>
    </SidebarFrame>
  )
}

function SignedInSidebar({
  action,
  editing,
  footerTop,
  usageEnd,
  noUsage,
}: {
  action: ReactNode
  editing?: boolean
  footerTop?: ReactNode
  usageEnd?: ReactNode
  noUsage?: boolean
}) {
  const w = useChatWords()
  return (
    <SidebarFrame
      brand={<Brand />}
      action={action}
      footer={
        <Nav label={w.account} density="pointer">
          {footerTop}
          {!noUsage &&
            (usageEnd ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <SidebarUsage />
                </div>
                {usageEnd}
              </div>
            ) : (
              <SidebarUsage />
            ))}
          <NavItem icon={CircleUser} end={<Ellipsis aria-hidden />}>
            chat966a
          </NavItem>
        </Nav>
      }
    >
      <SidebarSection>
        <Nav label={w.sidebar} density="pointer">
          <NavItem
            icon={SquarePen}
            end={
              <>
                <Kbd>Ctrl</Kbd>
                <Kbd>⇧</Kbd>
                <Kbd>O</Kbd>
              </>
            }
          >
            {w.newChat}
          </NavItem>
          <NavItem
            icon={Search}
            end={
              <>
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </>
            }
          >
            {w.search}
          </NavItem>
          <NavItem icon={GalleryVerticalEnd}>{w.results}</NavItem>
          <NavItem icon={FolderOpen}>{w.files}</NavItem>
        </Nav>
      </SidebarSection>
      <SidebarLists editing={editing} />
    </SidebarFrame>
  )
}

function Rail({ signedIn, onExpand }: { signedIn: boolean; onExpand: () => void }) {
  const w = useChatWords()
  const side = 'right' as const
  return (
    <SidebarRail
      label={w.sidebar}
      end={
        <>
          {signedIn && <SidebarUsage rail />}
          <Tooltip content={signedIn ? w.account : w.signIn} side={side}>
            <IconButton
              icon={signedIn ? CircleUser : LogIn}
              aria-label={signedIn ? w.account : w.signIn}
            />
          </Tooltip>
        </>
      }
    >
      <Tooltip content={w.expand} side={side}>
        <IconButton icon={PanelLeft} aria-label={w.expand} onClick={onExpand} />
      </Tooltip>
      <Tooltip content={w.newChat} side={side}>
        <IconButton icon={SquarePen} aria-label={w.newChat} />
      </Tooltip>
      {signedIn && (
        <>
          <Tooltip content={w.search} side={side}>
            <IconButton icon={Search} aria-label={w.search} />
          </Tooltip>
          <Tooltip content={w.results} side={side}>
            <IconButton icon={GalleryVerticalEnd} aria-label={w.results} />
          </Tooltip>
          <Tooltip content={w.files} side={side}>
            <IconButton icon={FolderOpen} aria-label={w.files} />
          </Tooltip>
        </>
      )}
    </SidebarRail>
  )
}

function DemoPanel({
  onClose,
  page,
  view,
}: {
  onClose: () => void
  page: boolean
  view: PanelView
}) {
  const w = useChatWords()
  const preview = view === 'text' || view === 'image' || view === 'page' || view === 'big'
  const [tab, setTab] = useState(preview ? 'preview' : 'files')
  return (
    <SidePanel
      title={w.panelFiles}
      page={page}
      onClose={onClose}
      flush={tab === 'preview' && preview}
      heading={
        <Tabs
          label={w.panelFiles}
          value={tab}
          onValueChange={setTab}
          items={[
            { id: 'files', label: w.panelFiles },
            { id: 'preview', label: w.panelPreview },
            { id: 'steps', label: w.panelSteps },
          ]}
        />
      }
    >
      {view === 'empty' || tab === 'steps' || (tab === 'preview' && !preview) ? (
        <EmptyState>{w.panelEmpty}</EmptyState>
      ) : tab === 'preview' ? (
        <PanelPreview view={view} />
      ) : (
        <PanelFiles view={view} />
      )}
    </SidePanel>
  )
}

export interface ShellDemoProps {
  signedIn?: boolean
  /** The sidebar at the start: docked on a desktop, opened over the content elsewhere. */
  sidebarOpen?: boolean
  panelOpen?: boolean
  /** What the panel shows. */
  panel?: PanelView
  /** One chat row is being renamed. */
  renaming?: boolean
  title?: string
  /** A row over the account row of the sidebar's footer (#976: the invitation, marked out). */
  footerTop?: ReactNode
  /** A button to the right of the usage bar (#976: the invitation). */
  usageEnd?: ReactNode
  /** No usage row: a window on the person's own models. */
  noUsage?: boolean
  children?: ReactNode
}

export function ShellDemo({
  signedIn = true,
  sidebarOpen: sidebarOpenAtStart,
  panelOpen: panelOpenAtStart = false,
  panel = 'empty',
  renaming = false,
  title,
  footerTop,
  usageEnd,
  noUsage,
  children,
}: ShellDemoProps) {
  const w = useChatWords()
  const mode = useLayoutMode()
  const [sidebarOpen, setSidebarOpen] = useState(sidebarOpenAtStart ?? mode.sidebar === 'docked')
  const [panelOpen, setPanelOpen] = useState(panelOpenAtStart)
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [panelWidth, setPanelWidth] = useState(480)
  const collapse = (
    <Tooltip content={w.collapse} side="bottom">
      <IconButton
        icon={PanelLeftClose}
        aria-label={w.collapse}
        size="sm"
        onClick={() => setSidebarOpen(false)}
      />
    </Tooltip>
  )
  const Sidebar = signedIn ? SignedInSidebar : SignedOutSidebar
  const editing = renaming
  return (
    <AppShell
      mode={mode}
      sidebar={
        <Sidebar
          action={collapse}
          editing={editing}
          footerTop={footerTop}
          usageEnd={usageEnd}
          noUsage={noUsage}
        />
      }
      rail={<Rail signedIn={signedIn} onExpand={() => setSidebarOpen(true)} />}
      sidebarOpen={sidebarOpen}
      onSidebarOpenChange={setSidebarOpen}
      sidebarWidth={sidebarWidth}
      onSidebarResize={setSidebarWidth}
      sidebarLabel={w.sidebar}
      sidebarResizeLabel={w.sidebarWidth}
      panel={
        <DemoPanel view={panel} page={mode.panel === 'page'} onClose={() => setPanelOpen(false)} />
      }
      panelOpen={panelOpen}
      onPanelOpenChange={setPanelOpen}
      panelWidth={panelWidth}
      onPanelResize={setPanelWidth}
      panelLabel={w.panelFiles}
      panelResizeLabel={w.panelWidth}
      topBar={
        <TopBar
          leading={
            <IconButton icon={Menu} aria-label={w.menu} onClick={() => setSidebarOpen(true)} />
          }
          title={title ?? w.brand}
          trailing={
            <>
              <IconButton icon={SquarePen} aria-label={w.newChat} />
              {signedIn && <IconButton icon={Ellipsis} aria-label={w.more} />}
            </>
          }
        />
      }
    >
      {children ?? (
        <div className="sb-home">
          {mode.topBar ? <h2>{w.greeting}</h2> : <h1>{w.greeting}</h1>}
          <p>{w.greetingLead}</p>
        </div>
      )}
    </AppShell>
  )
}
