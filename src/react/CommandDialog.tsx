/** @jsxRuntime automatic */
import { cx } from './cx.ts'
import { CommandList, type CommandListProps } from './CommandList.tsx'
import { Dialog } from './Dialog.tsx'

/**
 * A command palette (#969): the `CommandList` in a dialog that keeps its top edge while the
 * results change, and takes the whole screen on a phone (the keyboard is under it).
 */
export function CommandDialog({
  open,
  onOpenChange,
  title,
  className,
  ...list
}: Omit<CommandListProps, 'label' | 'autoFocus'> & {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Names the dialog and the search field: «Поиск». */
  title: string
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      hideTitle
      size="lg"
      align="top"
      phonePage
      className={cx('ui-command-dialog', className)}
    >
      <CommandList label={title} autoFocus {...list} />
    </Dialog>
  )
}
