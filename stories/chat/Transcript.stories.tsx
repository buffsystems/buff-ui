import type { Meta, StoryObj } from '@storybook/react-vite'
import { History } from 'lucide-react'
import {
  Button,
  Callout,
  DropOverlay,
  FileCard,
  PlanCard,
  PlanDock,
  ImageCard,
  MemoryChip,
  NoticeRow,
  QueueChips,
  ScrollToEnd,
  StatusRow,
  TodoCard,
  Turn,
  TurnStatus,
} from '../../src/react/index.ts'
import { appFrame } from './frame.tsx'
import { ShellDemo } from './ShellDemo.tsx'
import {
  Answer,
  Ask,
  Cards,
  ChatDemo,
  DemoComposer,
  Reply,
  StepsSummary,
  Summary,
  useTranscriptWords,
} from './TranscriptDemo.tsx'

/**
 * The chat transcript: the person's message, one line of what the agent did, the files it
 * handed over as cards, the answer with its actions — and the dock under it.
 */
const meta = {
  title: 'Chat/Transcript',
  decorators: [appFrame],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function Conversation() {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer />}>
        <NoticeRow icon={History}>{t.compacted}</NoticeRow>
        <Turn>
          <Ask />
          <StepsSummary state="done" label={t.done} density="normal" />
          <TodoCard
            title={t.todo}
            progress={t.todoProgress}
            statusLabels={t.todoStatus}
            items={t.todos.map((content, i) => ({
              content,
              status: i < 2 ? 'completed' : i === 2 ? 'in_progress' : 'pending',
            }))}
          />
          <Reply always>
            <Cards />
            <Answer source={t.answer} />
            <MemoryChip
              label={t.memory}
              text={t.memoryText}
              action={
                <Button variant="ghost" size="sm">
                  {t.undo}
                </Button>
              }
            />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

function LongStrings() {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo dock={<DemoComposer files />}>
        <Turn>
          <Ask long />
          <Summary state="done" label={t.thought} />
          <Reply>
            <FileCard name={t.fileName} missing={t.fileGone} />
            <ImageCard
              alt={t.image}
              name={t.imageName}
              problem={t.imageProblem}
              openLabel={t.openImage}
            />
            <ImageCard
              alt={t.image}
              name={t.imageName}
              meta={t.imageMeta}
              loading
              openLabel={t.openImage}
            />
            <Answer
              source={`${t.answerShort}\n\n\`${'/home/user/' + 'very-long-folder-name/'.repeat(6)}file.txt\``}
            />
          </Reply>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

function Ended({ tone }: { tone: 'stopped' | 'failed' }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo
        dock={
          <>
            {tone === 'failed' && <StatusRow tone="warn">{t.usage}</StatusRow>}
            <DemoComposer />
          </>
        }
      >
        <Turn>
          <Ask />
          <StepsSummary
            state={tone}
            label={tone === 'failed' ? t.failed : t.stopped}
            density="normal"
          />
          <TurnStatus
            tone={tone}
            label={tone === 'failed' ? t.failed : t.stopped}
            actions={
              <>
                <Button variant="outline" size="sm">
                  {t.retryTurn}
                </Button>
                <Button variant="ghost" size="sm">
                  {t.editTurn}
                </Button>
              </>
            }
          >
            {tone === 'failed' && <Callout tone="crit">{t.failure}</Callout>}
          </TurnStatus>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

function Waiting() {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo
        dock={
          <>
            <PlanDock
              title={t.planTitle}
              lead={t.planLead}
              approveLabel={t.planGo}
              reviseLabel={t.planRevise}
              declineLabel={t.planNo}
              remarkLabel={t.planComment}
              sendLabel={t.planSend}
              backLabel={t.planBack}
              emptyProblem={t.planEmpty}
              onApprove={() => {}}
              onRevise={() => {}}
              onDecline={() => {}}
            />
            <DemoComposer mode="stop" />
          </>
        }
      >
        <Turn>
          <Ask />
          <Summary state="waiting" label={t.waitingLine} />
          <PlanCard title={t.planCard}>
            <Answer source={t.plan} />
          </PlanCard>
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

function Working({ dropping = false }) {
  const t = useTranscriptWords()
  return (
    <ShellDemo>
      <ChatDemo
        floating={<ScrollToEnd visible fresh label={t.toEnd} onClick={() => {}} />}
        overlay={<DropOverlay active={dropping} label={t.drop} hint={t.dropHint} />}
        dock={
          <>
            <StatusRow busy aside="0:12">
              {t.waking}
            </StatusRow>
            <QueueChips
              label={t.queued}
              items={[{ id: '1', text: t.queuedText }]}
              removeLabel={t.takeBack}
              onRemove={() => {}}
              sendNowLabel={t.sendNow}
              onSendNow={() => {}}
            />
            <DemoComposer mode="queue" text={t.queuedText} />
          </>
        }
      >
        <Turn>
          <Ask />
          <StepsSummary state="done" label={t.done} density="normal" />
          <Reply>
            <Answer source={t.answer} />
          </Reply>
        </Turn>
        <Turn last>
          <Ask />
          <StepsSummary state="running" label={t.running} density="normal" running />
        </Turn>
      </ChatDemo>
    </ShellDemo>
  )
}

/** A finished turn: the collapsed line, the plan, the picture and the file as cards, the answer. */
export const Conversation_: Story = { name: 'Conversation', render: () => <Conversation /> }
/** Very long strings and the cards' other states: a file that is gone, a picture that failed or loads. */
export const Long: Story = { render: () => <LongStrings /> }
/** The person stopped the run: what was done stays, with a way to go on. */
export const Stopped: Story = { render: () => <Ended tone="stopped" /> }
/** The turn failed: the reason in words, a retry, the limit line over the box. */
export const Failed: Story = { render: () => <Ended tone="failed" /> }
/** «План» mode asks before acting: the question is docked above the composer. */
export const WaitingForAnswer: Story = { render: () => <Waiting /> }
/** The agent works: a live line, a queued message, the way down to the newest message. */
export const Running: Story = { render: () => <Working /> }
/** Files dragged over the chat. */
export const Dropping: Story = { render: () => <Working dropping /> }
