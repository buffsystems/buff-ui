/*
  The app shell's layout rule (#969): one pure answer to «what does this window do with the
  sidebar, the side panel, the pickers and the settings». Width picks the form factor; the
  pointer picks what a finger needs (sheets). The numbers are the layout tokens.
*/
import { tokens } from '../tokens/tokens.ts'

export type FormFactor = 'desktop' | 'tablet-landscape' | 'tablet-portrait' | 'phone'
export type Pointer = 'fine' | 'coarse'

export interface LayoutMode {
  form: FormFactor
  pointer: Pointer
  /** At rest: docked beside the chat, an icon rail that opens over it, or an off-canvas drawer. */
  sidebar: 'docked' | 'rail' | 'drawer'
  /** The side panel: beside the chat, over it, or a page of its own with a way back. */
  panel: 'docked' | 'overlay' | 'page'
  /** Pickers and menus: anchored to their control, or a sheet from the bottom edge. */
  pickers: 'popover' | 'sheet'
  /** Settings: a dialog with a section list, a dialog with the sections as tabs, or a page. */
  settings: 'dialog' | 'dialog-tabs' | 'page'
  /** A bar over the content (menu, title, actions): a phone has no other place for them. */
  topBar: boolean
}

export const BREAKPOINTS = { desktop: 1280, tabletLandscape: 1024, tabletPortrait: 768 } as const

/** The narrowest the chat may get before the sidebar gives its place to the panel. */
export const MIN_MAIN = 560
export const SIDEBAR_MIN = 240
export const SIDEBAR_MAX = 360

function formFactor(width: number): FormFactor {
  if (width >= BREAKPOINTS.desktop) return 'desktop'
  if (width >= BREAKPOINTS.tabletLandscape) return 'tablet-landscape'
  if (width >= BREAKPOINTS.tabletPortrait) return 'tablet-portrait'
  return 'phone'
}

export function layoutMode(width: number, pointer: Pointer): LayoutMode {
  const form = formFactor(width)
  const phone = form === 'phone'
  return {
    form,
    pointer,
    sidebar: form === 'desktop' ? 'docked' : phone ? 'drawer' : 'rail',
    panel: phone ? 'page' : form === 'tablet-portrait' ? 'overlay' : 'docked',
    pickers: phone && pointer === 'coarse' ? 'sheet' : 'popover',
    // A portrait tablet keeps the section list at the side too: eight sections do not fit a tab
    // bar 800px wide, and the list leaves the section the dialog's full height.
    settings: phone ? 'page' : 'dialog',
    topBar: phone,
  }
}

/** Whether a docked sidebar and a docked panel leave the chat its minimum width. */
export function sidebarFits(sizes: { width: number; sidebar: number; panel: number }): boolean {
  return sizes.panel === 0 || sizes.width - sizes.sidebar - sizes.panel >= MIN_MAIN
}

export function clampSidebarWidth(width: number): number {
  return Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(width)))
}

/** A docked panel's width: resizable up to half of a desktop window, 40% of a landscape tablet. */
export function clampPanelWidth(form: FormFactor, width: number, wanted: number): number {
  const min = tokens.layout.panelMin
  if (form === 'tablet-landscape') return Math.max(min, Math.round(width * 0.4))
  return Math.min(Math.max(min, Math.floor(width / 2)), Math.max(min, Math.round(wanted)))
}
