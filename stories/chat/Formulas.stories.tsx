// Formulas in an answer (#1029): drawn by KaTeX in the text's own colour, a wide one scrolling in
// its own box, an unreadable one left as its source — and prices and shell variables left alone.
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Markdown } from '../../src/react/index.ts'
import { FORMULA_ANSWER, FORMULA_ANSWER_OPEN } from '../formula-sample.ts'

const meta = { title: 'Chat/Formulas' } satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Answer: Story = {
  render: () => (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <Markdown source={FORMULA_ANSWER} />
    </div>
  ),
}

/** The answer is still being written: the open formula is its source, the text above stays. */
export const Writing: Story = {
  render: () => (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      <Markdown source={FORMULA_ANSWER_OPEN} streaming />
    </div>
  ),
}
