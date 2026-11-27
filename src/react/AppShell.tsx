/** @jsxRuntime automatic */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  clampPanelWidth,
  clampSidebarWidth,
  SIDEBAR_MAX,
  SIDEBAR_MIN,
  sidebarFits,
  type LayoutMode,
} from '../shared/layout.ts'
import { tokens } from '../tokens/tokens.ts'
import { cx } from './cx.ts'
import { Drawer } from './Drawer.tsx'
import { ResizeHandle } from './ResizeHandle.tsx'

export interface AppShellProps {
  /** From `useLayoutMode()` (or `layoutMode(width, pointer)`): what this window does. */
  mode: LayoutMode
  /** The whole sidebar (a `SidebarFrame`). */
  sidebar: ReactNode
  /** The icon rail shown where the sidebar is collapsed (a `SidebarRail`). */
  rail: ReactNode
  /**
   * A desktop: docked (true) or collapsed to the rail. A tablet: opened over the content.
   * A phone: the drawer is open.
   */
  sidebarOpen: boolean
  onSidebarOpenChange: (open: boolean) => void
  /** The docked sidebar's width, px (240–360); the default is the layout token. */
  sidebarWidth?: number
  onSidebarResize?: (width: number) => void
  onSidebarResizeEnd?: (width: number) => void
  /** Names the sidebar where it is a modal layer, and its resize handle. */
  sidebarLabel: string
  sidebarResizeLabel: string
  /** The side panel (a `SidePanel`), when the screen has one. */
  panel?: ReactNode
  panelOpen?: boolean
  onPanelOpenChange?: (open: boolean) => void
  panelWidth?: number
  onPanelResize?: (width: number) => void
  onPanelResizeEnd?: (width: number) => void
  panelLabel?: string
  panelResizeLabel?: string
  /** The bar over the content on a phone (a `TopBar`); other form factors do not show it. */
  topBar?: ReactNode
  className?: string
  /** The main content. */
  children: ReactNode
}

function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(el.clientWidth))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/**
 * The frame of an app with a sidebar, a main area and an optional side panel (#969). One
 * component for four form factors — what each does is `mode`:
 *  - desktop: the sidebar is docked and resizable, or collapsed to the rail; the panel is
 *    docked and resizable. If both would squeeze the main area under 560px, the sidebar shows
 *    as the rail until the panel closes.
 *  - tablet, landscape: the rail; the sidebar opens over the content with a scrim; the panel
 *    is docked at 40% of the window.
 *  - tablet, portrait: the rail; the sidebar and the panel both open over the content, one at
 *    a time.
 *  - phone: a top bar; the sidebar is an off-canvas drawer; the panel replaces the content.
 * The layers over the content are modal (focus trapped, Escape and the scrim close them).
 */
export function AppShell({
  mode,
  sidebar,
  rail,
  sidebarOpen,
  onSidebarOpenChange,
  sidebarWidth = tokens.layout.sidebar,
  onSidebarResize,
  onSidebarResizeEnd,
  sidebarLabel,
  sidebarResizeLabel,
  panel,
  panelOpen = false,
  onPanelOpenChange,
  panelWidth = 480,
  onPanelResize,
  onPanelResizeEnd,
  panelLabel,
  panelResizeLabel,
  topBar,
  className,
  children,
}: AppShellProps) {
  const [ref, width] = useWidth()
  const hasPanel = Boolean(panel) && panelOpen
  const docksPanel = hasPanel && mode.panel === 'docked'
  const panelPx = docksPanel ? clampPanelWidth(mode.form, width || 1440, panelWidth) : 0
  const sidebarPx = clampSidebarWidth(sidebarWidth)
  const docked =
    mode.sidebar === 'docked' &&
    sidebarOpen &&
    (width === 0 || sidebarFits({ width, sidebar: sidebarPx, panel: panelPx }))
  const overSidebar = mode.sidebar !== 'docked' && sidebarOpen
  // One layer over the content at a time: the sidebar wins over the panel while it is open.
  const overPanel = hasPanel && mode.panel === 'overlay' && !overSidebar
  const pagePanel = hasPanel && mode.panel === 'page'

  return (
    <div ref={ref} className={cx('ui-shell', `ui-shell--${mode.form}`, className)}>
      {mode.sidebar !== 'drawer' && (
        <div
          className={cx('ui-shell__sidebar', !docked && 'ui-shell__sidebar--rail')}
          style={docked ? { width: sidebarPx } : undefined}
        >
          {docked ? sidebar : rail}
          {docked && onSidebarResize && (
            <ResizeHandle
              aria-label={sidebarResizeLabel}
              direction="horizontal"
              size={sidebarPx}
              min={SIDEBAR_MIN}
              max={SIDEBAR_MAX}
              onResize={onSidebarResize}
              onResizeEnd={onSidebarResizeEnd}
              collapseBelow={SIDEBAR_MIN - 40}
              onCollapse={() => onSidebarOpenChange(false)}
              className="ui-shell__resize ui-shell__resize--sidebar"
            />
          )}
        </div>
      )}
      <Drawer
        open={overSidebar}
        onOpenChange={onSidebarOpenChange}
        side="left"
        title={sidebarLabel}
        hideTitle
        hideClose
        initialFocus="sheet"
        className={cx('ui-shell__drawer', mode.form !== 'phone' && 'ui-shell__drawer--tablet')}
      >
        {sidebar}
      </Drawer>

      <div className="ui-shell__content">
        {mode.topBar && !pagePanel && topBar}
        <main className="ui-shell__main" hidden={pagePanel}>
          {children}
        </main>
        {pagePanel && <div className="ui-shell__page">{panel}</div>}
      </div>

      {docksPanel && (
        <aside aria-label={panelLabel} className="ui-shell__panel" style={{ width: panelPx }}>
          {mode.form === 'desktop' && onPanelResize && (
            <ResizeHandle
              aria-label={panelResizeLabel ?? panelLabel ?? ''}
              direction="horizontal"
              edge="start"
              size={panelPx}
              min={tokens.layout.panelMin}
              max={Math.max(tokens.layout.panelMin, Math.floor((width || 1440) / 2))}
              onResize={onPanelResize}
              onResizeEnd={onPanelResizeEnd}
              className="ui-shell__resize ui-shell__resize--panel"
            />
          )}
          {panel}
        </aside>
      )}
      <Drawer
        open={overPanel}
        onOpenChange={(open) => onPanelOpenChange?.(open)}
        side="right"
        title={panelLabel ?? ''}
        hideTitle
        hideClose
        initialFocus="sheet"
        className="ui-shell__panel-drawer"
      >
        {panel}
      </Drawer>
    </div>
  )
}
