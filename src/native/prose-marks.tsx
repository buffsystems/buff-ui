/** @jsxRuntime automatic */
import { createContext, Fragment, useContext } from 'react'
import { markPieces } from '../shared/chat/attachment-marks.ts'
import { Text } from './Text.tsx'
import { useTheme } from './theme.tsx'

/**
 * The attachments a sent message holds (#1146): their marks in its text («[Картинка 1]») are
 * presses that open them; `held` — their numbers.
 */
export interface ProseMarks {
  held: ReadonlySet<number>
  onMark?: (n: number) => void
}

export const ProseMarksContext = createContext<ProseMarks | null>(null)

/** Words with the marks of the message's attachments in them: the number and the mark, tinted. */
export function MarkedWords({ text }: { text: string }) {
  const marks = useContext(ProseMarksContext)
  const c = useTheme().colors
  if (!marks) return <Fragment>{text}</Fragment>
  return markPieces(text, marks.held).map((piece, i) => {
    if (piece.kind === 'text') return <Fragment key={i}>{piece.text}</Fragment>
    const press = marks.onMark
    return (
      <Text
        key={i}
        {...(press ? { onPress: () => press(piece.n), accessibilityRole: 'link' as const } : {})}
        accessibilityLabel={piece.label.slice(1, -1)}
        style={{ backgroundColor: c.brandSoft, color: c.primary, fontWeight: '600' }}
      >
        {` ${piece.label.slice(1, -1)} `}
      </Text>
    )
  })
}
