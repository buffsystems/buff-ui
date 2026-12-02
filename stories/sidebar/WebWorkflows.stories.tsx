import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Play } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Tabs } from '../../src/react/index.ts'
import { appFrame } from '../chat/frame.tsx'
import { workflowRuns, workflows } from '../mobile/fixtures-buffcode.ts'
import { SidebarDemo } from './SidebarDemo.tsx'

/**
 * «Сценарии» on the web (#1066): the page the window and the phone already have, drawn with the
 * web's parts from the same data — the saved workflows as cards (what each does, when to use it,
 * «Запустить» and «Подробнее») and their runs with a state said in words and in colour.
 */
const meta = {
  title: 'Sidebar/Web workflows',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const RUN = {
  running: { tone: 'info', label: 'Идёт' },
  done: { tone: 'ok', label: 'Готов' },
  failed: { tone: 'crit', label: 'Не удался' },
  paused: { tone: 'warn', label: 'На паузе' },
} as const

function Page({ tab: tabAtStart }: { tab: 'saved' | 'runs' }) {
  const [tab, setTab] = useState<string>(tabAtStart)
  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: '24px 32px', width: '100%' }}>
      <PageHeader
        title="Сценарии"
        subtitle="Готовые последовательности шагов: запустите — агент пройдёт их сам и покажет ход."
      />
      <div style={{ margin: '16px 0' }}>
        <Tabs
          variant="pill"
          label="Сценарии"
          value={tab}
          onValueChange={setTab}
          items={[
            { id: 'saved', label: 'Сценарии', count: workflows.length },
            { id: 'runs', label: 'Запуски', count: workflowRuns.length },
          ]}
        />
      </div>
      {tab === 'saved' ? (
        <div
          style={{
            display: 'grid',
            gap: 12,
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          }}
        >
          {workflows.map((workflow) => (
            <Card
              key={workflow.id}
              style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16 }}
            >
              <strong style={{ fontSize: 15 }}>{workflow.name}</strong>
              <span style={{ color: 'var(--fg-2)' }}>{workflow.description}</span>
              {workflow.whenToUse && (
                <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>
                  Когда использовать: {workflow.whenToUse}
                </span>
              )}
              {workflow.lastRun && (
                <span style={{ fontSize: 13, color: 'var(--muted-foreground)' }}>
                  Последний запуск: {workflow.lastRun}
                </span>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 8 }}>
                <Button size="sm" variant="primary" leadingIcon={Play}>
                  Запустить
                </Button>
                <Button size="sm" variant="ghost">
                  Подробнее
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card style={{ padding: 0 }}>
          {workflowRuns.map((run, i) => (
            <div
              key={run.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minHeight: 52,
                padding: '0 16px',
                borderTop: i ? '1px solid var(--border)' : undefined,
              }}
            >
              <Badge tone={RUN[run.state].tone} dot size="sm">
                {RUN[run.state].label}
              </Badge>
              <span style={{ flex: 1, minWidth: 0 }}>{run.label}</span>
              <span
                style={{
                  fontSize: 13,
                  color: 'var(--muted-foreground)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {run.elapsed}
              </span>
              <Button size="sm" variant="ghost">
                Открыть
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

/** The saved workflows: a card each. */
export const Saved: Story = {
  render: () => (
    <SidebarDemo surface="web" view="recents" current="workflows">
      <Page tab="saved" />
    </SidebarDemo>
  ),
}
/** Their runs: a state in words and in colour, how long each took. */
export const Runs: Story = {
  render: () => (
    <SidebarDemo surface="web" view="recents" current="workflows">
      <Page tab="runs" />
    </SidebarDemo>
  ),
}
