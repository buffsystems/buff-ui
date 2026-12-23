import type { Meta, StoryObj } from '@storybook/react-vite'
import { SendingView, type SendingProps } from '../../src/native/screens/buffcode/index.ts'
import { Screen, TopBar } from '../../src/native/index.ts'
import { withPhone } from './PhoneFrame.tsx'

/**
 * Отправка первого сообщения (#1218): после «Отправить» вместо застывшей формы — дышащий мозг,
 * таймер и шаги: загрузка вложений с долей, пробуждение облачной машины, создание чата.
 */
const meta = {
  title: 'Mobile/BuffCode/Sending',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const vm = 'vm347569.cloud.nuxt.network'
const page = (seconds: number, props: Omit<SendingProps, 'since'>): Story => ({
  render: () => (
    <>
      <TopBar
        title="Новый чат"
        subtitle={props.name}
        onMenu={() => undefined}
        onBack={() => undefined}
      />
      <Screen scroll={false}>
        <SendingView {...props} since={Date.now() - seconds * 1000} />
      </Screen>
    </>
  ),
})

/** Файлы ещё едут на машину. */
export const Uploading = page(4, {
  phase: 'files',
  name: vm,
  files: { total: 2, sent: 1, share: 0.64 },
})
/** Файлы на месте, машина создаёт чат: доли нет, идёт таймер. */
export const Creating = page(23, {
  phase: 'chat',
  name: vm,
  files: { total: 2, sent: 2, share: 1 },
})
/** Без вложений — один шаг. */
export const NoFiles = page(2, { phase: 'chat', name: vm })
/** Облачная машина спит: сообщение ждёт её у сервиса. */
export const Waking = page(72, {
  phase: 'waking',
  name: 'Buff',
  files: { total: 1, sent: 1, share: 1 },
})
