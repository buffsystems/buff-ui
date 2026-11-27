// The app shell's layout rule (#969): what each form factor does with the sidebar, the side
// panel, the pickers and the settings — by the window's width and by what points at it.
import { describe, expect, it } from 'vitest'
import {
  clampPanelWidth,
  clampSidebarWidth,
  layoutMode,
  sidebarFits,
} from '../src/shared/layout.ts'

describe('layoutMode', () => {
  it('a desktop: docked sidebar, docked panel, popovers, a settings dialog, no top bar', () => {
    expect(layoutMode(1440, 'fine')).toEqual({
      form: 'desktop',
      pointer: 'fine',
      sidebar: 'docked',
      panel: 'docked',
      pickers: 'popover',
      settings: 'dialog',
      topBar: false,
    })
  })

  it('a tablet in landscape: an icon rail, the panel still beside the chat', () => {
    const mode = layoutMode(1180, 'coarse')
    expect(mode.form).toBe('tablet-landscape')
    expect([mode.sidebar, mode.panel, mode.pickers, mode.settings]).toEqual([
      'rail',
      'docked',
      'popover',
      'dialog',
    ])
  })

  it('a tablet in portrait: the rail, the panel over the chat, a settings dialog with its list', () => {
    const mode = layoutMode(820, 'coarse')
    expect(mode.form).toBe('tablet-portrait')
    expect([mode.sidebar, mode.panel, mode.pickers, mode.settings]).toEqual([
      'rail',
      'overlay',
      'popover',
      'dialog',
    ])
  })

  it('a phone: a drawer, the panel as a page, bottom sheets, settings as a page, a top bar', () => {
    expect(layoutMode(390, 'coarse')).toEqual({
      form: 'phone',
      pointer: 'coarse',
      sidebar: 'drawer',
      panel: 'page',
      pickers: 'sheet',
      settings: 'page',
      topBar: true,
    })
  })

  it('the edges: 1280, 1024 and 768 start the wider form', () => {
    expect(layoutMode(1280, 'fine').form).toBe('desktop')
    expect(layoutMode(1279, 'fine').form).toBe('tablet-landscape')
    expect(layoutMode(1024, 'fine').form).toBe('tablet-landscape')
    expect(layoutMode(1023, 'fine').form).toBe('tablet-portrait')
    expect(layoutMode(768, 'coarse').form).toBe('tablet-portrait')
    expect(layoutMode(767, 'coarse').form).toBe('phone')
  })

  it('a narrow window under a mouse keeps popovers: a sheet is for a finger', () => {
    expect(layoutMode(600, 'fine').pickers).toBe('popover')
    expect(layoutMode(600, 'coarse').pickers).toBe('sheet')
  })
})

describe('sharing the width', () => {
  it('the sidebar stays docked while the chat keeps 560px', () => {
    expect(sidebarFits({ width: 1440, sidebar: 280, panel: 480 })).toBe(true)
    expect(sidebarFits({ width: 1440, sidebar: 280, panel: 0 })).toBe(true)
  })

  it('the sidebar drops to the rail when the panel would squeeze the chat under 560px', () => {
    expect(sidebarFits({ width: 1280, sidebar: 280, panel: 480 })).toBe(false)
    expect(sidebarFits({ width: 1440, sidebar: 360, panel: 600 })).toBe(false)
  })

  it('the sidebar resizes within 240–360', () => {
    expect(clampSidebarWidth(100)).toBe(240)
    expect(clampSidebarWidth(300)).toBe(300)
    expect(clampSidebarWidth(900)).toBe(360)
  })

  it('a desktop panel resizes from 360 to half of the window', () => {
    expect(clampPanelWidth('desktop', 1440, 100)).toBe(360)
    expect(clampPanelWidth('desktop', 1440, 500)).toBe(500)
    expect(clampPanelWidth('desktop', 1440, 2000)).toBe(720)
  })

  it('a landscape tablet panel is 40% of the window, never under 360', () => {
    expect(clampPanelWidth('tablet-landscape', 1180, 500)).toBe(472)
    expect(clampPanelWidth('tablet-landscape', 1024, 0)).toBe(410)
    expect(clampPanelWidth('tablet-landscape', 800, 0)).toBe(360)
  })
})
