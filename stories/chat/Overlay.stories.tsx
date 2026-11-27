import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { ChevronDown } from 'lucide-react'
import { Button, RadioGroup, RadioItem, ResponsiveOverlay } from '../../src/react/index.ts'
import { appFrame, useChatWords } from './frame.tsx'

/** One picker, two shapes: a popover beside its control, a bottom sheet on a phone. */
const meta = {
  title: 'Chat/ResponsiveOverlay',
  component: ResponsiveOverlay,
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ResponsiveOverlay>

export default meta
type Story = StoryObj<typeof meta>

function Demo() {
  const w = useChatWords()
  const [open, setOpen] = useState(true)
  const [tier, setTier] = useState('optimal')
  const tiers = [
    ['fast', w.tierFast, w.tierFastHint],
    ['optimal', w.tierOptimal, w.tierOptimalHint],
    ['strong', w.tierStrong, w.tierStrongHint],
    ['genius', w.tierGenius, w.tierGeniusHint],
  ] as const
  return (
    <div className="sb-home" style={{ justifyContent: 'flex-end', paddingBottom: 96 }}>
      <ResponsiveOverlay
        open={open}
        onOpenChange={setOpen}
        title={w.tierTitle}
        side="top"
        align="center"
        trigger={
          <Button variant="outline" trailingIcon={ChevronDown}>
            {tiers.find(([id]) => id === tier)?.[1]}
          </Button>
        }
      >
        <RadioGroup value={tier} onValueChange={setTier} aria-label={w.tierTitle}>
          {tiers.map(([id, label, hint]) => (
            <RadioItem key={id} value={id} label={label} hint={hint} />
          ))}
        </RadioGroup>
      </ResponsiveOverlay>
    </div>
  )
}

export const Picker: Story = {
  args: { open: true, onOpenChange: () => {}, trigger: <span />, title: '', children: null },
  render: () => <Demo />,
}
