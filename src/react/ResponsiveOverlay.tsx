/** @jsxRuntime automatic */
import { useRef, type ReactElement, type ReactNode } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { Drawer, DrawerBody } from './Drawer.tsx'
import { Popover, PopoverContent, PopoverTrigger, type PopoverContentProps } from './Popover.tsx'
import { Tooltip } from './Tooltip.tsx'
import { useLayoutMode } from './use-layout-mode.ts'

/**
 * A picker or a menu that fits its device (#969): a popover anchored to its control where
 * there is room or a mouse, a sheet from the bottom edge on a phone. The content is the same;
 * the sheet gets the title as its heading, the popover is named by it.
 */
export function ResponsiveOverlay({
  open,
  onOpenChange,
  trigger,
  title,
  tooltip,
  presentation,
  side,
  align = 'start',
  className,
  onClosed,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The control that opens it: a single button. */
  trigger: ReactElement
  title: string
  /** A hint on the control itself (an icon button's name). */
  tooltip?: string
  /** Default: by the window (`useLayoutMode().pickers`). */
  presentation?: 'popover' | 'sheet'
  side?: PopoverContentProps['side']
  align?: PopoverContentProps['align']
  /** On the popover's panel. */
  className?: string
  /**
   * After it has closed and given the focus back to its control: run a picked item's action here
   * when it opens a dialog or places the focus, so the focus comes back to the control after it.
   */
  onClosed?: () => void
  children: ReactNode
}) {
  const auto = useLayoutMode().pickers
  const sheet = (presentation ?? auto) === 'sheet'
  // A sheet is opened by a press, not by a Radix trigger: closing it hands the focus back.
  const opener = useRef<HTMLElement | null>(null)
  const hinted = (control: ReactElement) =>
    tooltip ? <Tooltip content={tooltip}>{control}</Tooltip> : control
  if (sheet) {
    return (
      <>
        {hinted(
          <Slot
            ref={opener}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => onOpenChange(true)}
          >
            {trigger}
          </Slot>,
        )}
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
          title={title}
          side="bottom"
          returnFocus={opener}
          {...(onClosed ? { onClosed } : {})}
        >
          <DrawerBody>{children}</DrawerBody>
        </Drawer>
      </>
    )
  }
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {hinted(<PopoverTrigger asChild>{trigger}</PopoverTrigger>)}
      <PopoverContent
        side={side}
        align={align}
        aria-label={title}
        className={className}
        // Radix gives the focus back to the control right after this handler.
        onCloseAutoFocus={onClosed && (() => void setTimeout(onClosed, 0))}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
