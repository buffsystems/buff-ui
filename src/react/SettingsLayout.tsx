/** @jsxRuntime automatic */
import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { cx } from './cx.ts'
import { Dialog } from './Dialog.tsx'
import { IconButton } from './IconButton.tsx'
import { ActionRow, Nav, NavItem } from './Nav.tsx'
import { TabPanel, Tabs } from './Tabs.tsx'
import { TopBar } from './TopBar.tsx'
import { useWords } from './words.ts'

export interface SettingsSection {
  id: string
  label: string
  icon?: LucideIcon
  /** One line under the label in a phone's section list. */
  hint?: string
}

export interface SettingsLayoutProps {
  /** `useLayoutMode().settings`. */
  mode: 'dialog' | 'dialog-tabs' | 'page'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** «Настройки». */
  title: string
  sections: SettingsSection[]
  /** The open section; `null` shows a page's section list (a dialog opens the first one). */
  current: string | null
  onSelect: (id: string | null) => void
  backLabel?: string
  /** The open section's content. */
  children: ReactNode
}

/**
 * Settings as one surface (#969). On a desktop and a landscape tablet: a dialog with the
 * section list at its side. On a portrait tablet: the same dialog with the sections as tabs.
 * On a phone: a page — the section list, then the section with a way back.
 */
export function SettingsLayout({
  mode,
  open,
  onOpenChange,
  title,
  sections,
  current,
  onSelect,
  backLabel,
  children,
}: SettingsLayoutProps) {
  const words = useWords()
  const section = sections.find((s) => s.id === current) ?? null
  const root = useRef<HTMLDivElement>(null)
  const shownId = (section ?? (mode === 'page' ? null : sections[0]))?.id ?? null
  const left = useRef<string | null>(null)
  // Focus follows the open section — on opening and whenever the section changes, also when the
  // caller changes it (a deep link that resolves late): the dialog's current row or tab, a
  // page's way back (or, back on a page's list, the row of the section just left). Focus the
  // person put inside the section's content stays where it is.
  useEffect(() => {
    if (!open) return
    const from = left.current
    left.current = shownId
    const frame = requestAnimationFrame(() => {
      const here = root.current?.closest('.ui-dialog') ?? root.current
      if (!here) return
      const active = document.activeElement
      const content = here.querySelector('.ui-settings__content')
      if (active && active !== content && content?.contains(active)) return
      const target =
        mode === 'page'
          ? shownId
            ? here.querySelector<HTMLElement>('.ui-top-bar button')
            : (here.querySelector<HTMLElement>(
                `.ui-settings__list [data-section="${from ?? ''}"]`,
              ) ?? here.querySelector<HTMLElement>('.ui-top-bar button'))
          : here.querySelector<HTMLElement>(
              '.ui-settings__nav [aria-current="page"], [role="tab"][data-state="active"]',
            )
      if (target && target !== active) target.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [open, mode, shownId])

  if (mode === 'page') {
    if (!open) return null
    const back = backLabel ?? words.back
    return (
      <div ref={root} className="ui-settings ui-settings--page">
        <TopBar
          leading={
            <IconButton
              icon={ArrowLeft}
              aria-label={back}
              onClick={() => (section ? onSelect(null) : onOpenChange(false))}
            />
          }
          title={section ? section.label : title}
        />
        <div className="ui-settings__content">
          {section ? (
            children
          ) : (
            <nav aria-label={title} className="ui-settings__list">
              {sections.map(({ id, label, icon: Icon, hint }) => (
                <ActionRow
                  key={id}
                  data-section={id}
                  icon={Icon && <Icon aria-hidden className="ui-settings__icon" />}
                  title={label}
                  hint={hint}
                  chevron
                  onClick={() => onSelect(id)}
                />
              ))}
            </nav>
          )}
        </div>
      </div>
    )
  }

  const shown = section ?? sections[0]
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="xl"
      className={cx(
        'ui-settings ui-settings--dialog',
        mode === 'dialog-tabs' && 'ui-settings--tabs',
      )}
    >
      {mode === 'dialog-tabs' ? (
        // The open section is the panel of its tab: each tab names a panel that is there.
        <Tabs
          label={title}
          items={sections.map(({ id, label, icon }) => ({ id, label, icon }))}
          value={shown.id}
          onValueChange={onSelect}
        >
          <TabPanel
            ref={root}
            value={shown.id}
            className="ui-settings__content"
            aria-label={shown.label}
          >
            {children}
          </TabPanel>
        </Tabs>
      ) : (
        <>
          <div ref={root} className="ui-settings__nav">
            <Nav label={title} onCard density="pointer">
              {sections.map(({ id, label, icon }) => (
                <NavItem
                  key={id}
                  icon={icon}
                  current={id === shown.id}
                  onClick={() => onSelect(id)}
                >
                  {label}
                </NavItem>
              ))}
            </Nav>
          </div>
          <div className="ui-settings__content" role="region" aria-label={shown.label}>
            <h3 className="ui-settings__heading">{shown.label}</h3>
            {children}
          </div>
        </>
      )}
    </Dialog>
  )
}

/** A titled block of a settings section: its rows under a small heading. */
export function SettingsGroup({
  title,
  hint,
  children,
}: {
  title?: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="ui-settings__group">
      {title && <h4 className="ui-settings__group-title">{title}</h4>}
      {hint && <p className="ui-settings__group-hint">{hint}</p>}
      {children}
    </section>
  )
}

/** One setting: what it is (and a line about it) at the start, its control at the end. */
export function SettingsRow({
  label,
  hint,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  /** The control: a switch, a select, a button. */
  children?: ReactNode
}) {
  return (
    <div className="ui-settings__row">
      <div className="ui-settings__row-text">
        <span className="ui-settings__row-label">{label}</span>
        {hint && <span className="ui-settings__row-hint">{hint}</span>}
      </div>
      {children && <div className="ui-settings__row-control">{children}</div>}
    </div>
  )
}
