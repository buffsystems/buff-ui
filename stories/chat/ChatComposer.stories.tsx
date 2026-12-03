import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { FileUp, Terminal } from 'lucide-react'
import {
  ChatComposer,
  Chip,
  ChipRow,
  ComposerMenu,
  ComposerMenuItem,
  SendButton,
} from '../../src/react/index.ts'
import type { ChatChoice } from '../../src/shared/composer.ts'
import { appFrame, useChatWords } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'

/**
 * The one chat composer in the browser (#1074): the web client (code.buff.systems) and the
 * desktop window (Buff Code) draw the same `ChatComposer` — the phone draws its native twin from
 * the same `composerView`. Over the box: where the message goes and the project; in its row «+»,
 * the work mode and the permissions as icons, the model's chip with its panel. The shots press
 * the chip, the panel's rows, «Отправить».
 */
const meta = {
  title: 'Chat/ChatComposer',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const nothing = () => undefined
const works = ['work', 'plan', 'setup'] as ChatChoice['works']
/** The web client: Buff's tiers, a project, the work mode; the cloud's permissions are its own. */
const web: ChatChoice = {
  project: { name: 'Исследования', onPress: nothing },
  model: { id: 'fast', name: 'Сбалансированная' },
  models: [
    { id: 'quick', name: 'Быстрая', hint: 'Короткие ответы и простые поручения' },
    { id: 'fast', name: 'Сбалансированная', hint: 'Повседневная работа' },
    { id: 'smart', name: 'Продвинутая', hint: 'Сложные задачи, где важна точность' },
  ],
  onPickModel: nothing,
  variant: 'default',
  variants: ['low', 'high'],
  onPickVariant: nothing,
  work: 'work',
  works,
  onWork: nothing,
}
/** The desktop window: the computer's models, its context window, agents and permissions. */
const desktop: ChatChoice = {
  project: { name: 'RBC/work', onPress: nothing },
  model: { id: 'flash', name: 'deepseek-v4.1-flash' },
  models: [
    { id: 'flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
    { id: 'kimi', name: 'kimi-k3', hint: 'litellm' },
    { id: 'sonnet', name: 'Claude Sonnet 5.5', hint: 'Anthropic' },
  ],
  onPickModel: nothing,
  variant: 'high',
  variants: ['low', 'medium', 'high', 'max'],
  onPickVariant: nothing,
  context: { tokens: 0, window: 500_000 },
  onPickContext: nothing,
  agents: [
    { id: 'build', name: 'build' },
    { id: 'reviewer', name: 'reviewer' },
  ],
  agent: 'build',
  onPickAgent: nothing,
  work: 'work',
  works,
  onWork: nothing,
  mode: 'ask',
  onMode: nothing,
}

function NewChat({ choice, text = '' }: { choice: ChatChoice; text?: string }) {
  const w = useChatWords()
  const [value, setValue] = useState(text)
  const [menu, setMenu] = useState(false)
  const [missing, setMissing] = useState(false)
  const project = choice.project
  const shown: ChatChoice = project ? { ...choice, project: { ...project, missing } } : choice
  return (
    <ShellDemo signedIn>
      <div className="sb-home">
        <h1>{w.greeting}</h1>
        <ChipRow className="sb-starters">
          {w.starters.map((s) => (
            <Chip key={s} onClick={() => setValue(s)}>
              {s}
            </Chip>
          ))}
        </ChipRow>
        <div className="sb-composer" style={{ width: '100%', maxWidth: 'var(--layout-text)' }}>
          <ChatComposer
            choice={shown}
            value={value}
            onChange={setValue}
            onSubmit={() => setMissing(!project?.name)}
            placeholder={w.ask}
            label={w.message}
            add={
              <ComposerMenu label={w.attach} open={menu} onOpenChange={setMenu}>
                <ComposerMenuItem icon={FileUp} label="Файл" onSelect={() => setMenu(false)} />
                <ComposerMenuItem icon={Terminal} label="Команды" onSelect={() => setMenu(false)} />
              </ComposerMenu>
            }
            send={<SendButton label={w.send} disabled={!value.trim()} />}
          />
        </div>
      </div>
    </ShellDemo>
  )
}

/** code.buff.systems: a new chat in a project — the project over the box, the tier in it. */
export const Web: Story = { render: () => <NewChat choice={web} /> }
/** Buff Code's window: the computer's model with its thinking; the permissions' icon. */
export const Desktop: Story = { render: () => <NewChat choice={desktop} /> }
/** A computer's chat without a project, sent: the chip is marked (the shot presses «Отправить»). */
export const DesktopNoProject: Story = {
  render: () => (
    <NewChat choice={{ ...desktop, project: { onPress: nothing } }} text="Почини сборку сайта" />
  ),
}
/** The start of the web client: where the message goes beside the project. */
export const WebWithTarget: Story = {
  render: () => (
    <NewChat
      choice={{
        ...desktop,
        target: { kind: 'computer', name: 'Alekseis-Mac-mini', onPress: nothing },
      }}
    />
  ),
}
export const DesktopEnglish: Story = { ...Desktop, globals: { locale: 'en' } }
