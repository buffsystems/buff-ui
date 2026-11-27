import type { Meta, StoryObj } from '@storybook/react-vite'
import { WifiOff } from 'lucide-react'
import { Button, StatusRow, Turn } from '../../src/react/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import {
  Answer,
  Ask,
  ChatDemo,
  DemoComposer,
  Reply,
  useTranscriptWords,
} from './TranscriptDemo.tsx'

/**
 * The composer's parts in a chat: the «+» menu (a file, the storage, «План», the connections),
 * the model chip with its tiers and thinking levels — a popover beside the control, a sheet on a
 * phone — attached files, and the status lines above the box.
 */
const meta = {
  title: 'Chat/ComposerParts',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Demo({ menu = false, tier = false, files = false, status = false }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo
        dock={
          <>
            {status && (
              <>
                <StatusRow icon={WifiOff}>{t.offline}</StatusRow>
                <StatusRow
                  tone="crit"
                  action={
                    <Button variant="outline" size="sm">
                      {t.tryAgain}
                    </Button>
                  }
                >
                  {t.silent}
                </StatusRow>
              </>
            )}
            <DemoComposer menu={menu} tier={tier} files={files} text={files ? t.queuedText : ''} />
          </>
        }
      >
        <Turn>
          <Ask />
          <Reply>
            <Answer source={t.answerShort} />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

/** «+»: what can be added to a message, and the connections the agent has. */
export const Menu: Story = { render: () => <Demo menu /> }
/** The model chip opened: four tiers, one line each, and the chosen tier's thinking levels. */
export const Tier: Story = { render: () => <Demo tier /> }
/** Files on a message being written: ready, going up, refused. */
export const Attachments: Story = { render: () => <Demo files /> }
/** Status lines above the box: no connection; a machine that does not answer, with a retry. */
export const Status: Story = { render: () => <Demo status /> }
