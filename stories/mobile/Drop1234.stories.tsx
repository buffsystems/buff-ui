import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { DropOverlay, StartScreen } from '../../src/native/index.ts'
import { NewSessionScreen, SessionScreen } from '../../src/native/screens/buffcode/index.ts'
import { base } from './BuffCodeSession.stories.tsx'
import { machine } from './fixtures-buffcode.ts'
import { withDevice, withPhone } from './PhoneFrame.tsx'

/** #1234: a screenshot's thumbnail, photos or files of another app held over a chat. */
const meta = {
  title: 'Mobile/Drop1234',
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const Held = ({ children }: { children: ReactNode }) => (
  <View style={{ flex: 1 }}>
    {children}
    <DropOverlay />
  </View>
)
const chat = (
  <Held>
    <SessionScreen {...base} running={false} prompt="Почему здесь съехала кнопка?" />
  </Held>
)

export const Chat: Story = { decorators: [withPhone], render: () => chat }
export const ChatTablet: Story = { decorators: [withDevice('tabletWide')], render: () => chat }
export const NewChat: Story = {
  decorators: [withPhone],
  render: () => (
    <Held>
      <NewSessionScreen
        install={machine}
        status={{ kind: 'online' }}
        choice={{ project: { name: 'shop-api' }, model: { id: 'balanced', name: 'Balanced' } }}
      />
    </Held>
  ),
}
export const Start: Story = {
  decorators: [withPhone],
  render: () => (
    <Held>
      <StartScreen
        guest={false}
        installs={[machine]}
        value=""
        target={{ id: 'buff', name: 'Buff' }}
      />
    </Held>
  ),
}
