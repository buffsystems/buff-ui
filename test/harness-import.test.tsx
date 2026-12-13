// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HarnessOffer, HarnessResult } from '../src/react/index.ts'
import {
  harnessAmount,
  harnessDefaultPick,
  harnessGroupLeaves,
  harnessTick,
  harnessToggle,
  type HarnessOfferView,
} from '../src/shared/harness-import-model.ts'

afterEach(cleanup)

const offer: HarnessOfferView = {
  scope: 'project',
  project: 'shop-api',
  groups: [
    {
      kind: 'mcp',
      items: [
        { name: 'postgres', source: 'claude' },
        { name: 'github', source: 'claude', state: 'exists' },
      ],
    },
    { kind: 'personalMcp', items: [{ name: 'sentry', source: 'claude', state: 'exists' }] },
    {
      kind: 'chats',
      items: [
        { name: 'shop-api', source: 'claude', count: 96 },
        {
          name: 'site',
          source: 'claude',
          children: [
            { name: 'a', source: 'claude' },
            { name: 'b', source: 'claude' },
          ],
        },
      ],
    },
    { kind: 'works', items: [{ name: 'CLAUDE.md', source: 'claude' }] },
  ],
}

describe('the Claude Code and Codex offer (#1138)', () => {
  test('picks every item that can be; never one already here or in «already works»', () => {
    expect([...harnessDefaultPick(offer.groups)]).toEqual([
      'mcp/claude:postgres',
      'chats/claude:shop-api',
      'chats/claude:site/claude:a',
      'chats/claude:site/claude:b',
    ])
  })

  test('a group is all, some or none; its amount counts chats a project stands for', () => {
    const chats = harnessGroupLeaves(offer.groups[2]!)
    const all = harnessDefaultPick(offer.groups)
    expect(harnessTick(chats, all)).toBe('all')
    expect(harnessAmount(chats, all)).toEqual({ picked: 98, total: 98 })
    const some = new Set([...all].filter((k) => k !== 'chats/claude:site/claude:a'))
    expect(harnessTick(chats, some)).toBe('some')
    expect(harnessAmount(chats, some)).toEqual({ picked: 97, total: 98 })
    expect(harnessTick(chats, harnessToggle(chats, some, false))).toBe('none')
    expect(harnessTick(chats, harnessToggle(chats, some, true))).toBe('all')
  })

  test('an item ticked off makes its group partial: «1 из 2» … and back', async () => {
    render(
      <HarnessOffer
        locale="ru"
        open
        offer={offer}
        expanded={['chats', 'chats/claude:site']}
        onMove={vi.fn()}
        onDecline={vi.fn()}
      />,
    )
    await userEvent.click(screen.getByRole('checkbox', { name: 'a' }))
    expect(screen.getByText('97 из 98')).toBeTruthy()
    expect(screen.getByText('1 из 2')).toBeTruthy()
    const group = screen.getByRole('checkbox', { name: 'Чаты' }) as HTMLInputElement
    expect(group.indeterminate).toBe(true)
    await userEvent.click(group)
    expect(screen.getByText('98')).toBeTruthy()
  })

  test('brings over the ticked groups, says where a project’s servers go', async () => {
    const onMove = vi.fn()
    render(<HarnessOffer locale="en" open offer={offer} onMove={onMove} onDecline={vi.fn()} />)
    expect(screen.getAllByText('Into the repository, .buffcode/')).toHaveLength(1)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Chats' }))
    await userEvent.click(screen.getByRole('button', { name: 'Bring over' }))
    expect(onMove).toHaveBeenCalledWith(['mcp/claude:postgres'])
  })

  test('nothing ticked: nothing to bring over', async () => {
    render(<HarnessOffer locale="en" open offer={offer} onMove={vi.fn()} onDecline={vi.fn()} />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Chats' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'MCP servers' }))
    expect(screen.getByRole('button', { name: 'Bring over' }).hasAttribute('disabled')).toBe(true)
  })

  test('Escape is an answer too: «Не переносить», never a «later»', async () => {
    const onDecline = vi.fn()
    render(<HarnessOffer locale="en" open offer={offer} onMove={vi.fn()} onDecline={onDecline} />)
    await userEvent.keyboard('{Escape}')
    expect(onDecline).toHaveBeenCalledOnce()
  })

  test('a file left out says why and cannot be ticked; the other files of .claude go as they lie', async () => {
    const files: HarnessOfferView = {
      scope: 'project',
      project: 'shop-api',
      groups: [
        {
          kind: 'claudeFiles',
          items: [
            { name: 'settings.json', source: 'claude', state: 'excluded', reason: 'хуки' },
            {
              name: 'workflows',
              source: 'claude',
              children: [{ name: 'deploy.md', source: 'claude' }],
            },
          ],
        },
      ],
    }
    expect([...harnessDefaultPick(files.groups)]).toEqual([
      'claudeFiles/claude:workflows/claude:deploy.md',
    ])
    render(
      <HarnessOffer
        locale="ru"
        open
        offer={files}
        expanded={['claudeFiles']}
        onMove={vi.fn()}
        onDecline={vi.fn()}
      />,
    )
    expect(screen.getByText('Другие файлы из .claude')).toBeTruthy()
    expect(
      screen.getByText(
        'В репозиторий, .buffcode/, с той же структурой; ссылки на .claude/ поведут на копии',
      ),
    ).toBeTruthy()
    expect(screen.getByText('не переносится: хуки')).toBeTruthy()
  })

  test('an item already in Buff Code is marked as skipped', async () => {
    render(
      <HarnessOffer
        locale="ru"
        open
        offer={offer}
        expanded={['mcp']}
        onMove={vi.fn()}
        onDecline={vi.fn()}
      />,
    )
    expect(screen.getByText('уже есть — пропустим')).toBeTruthy()
  })

  test('the result counts each group and names what was skipped and why', () => {
    render(
      <HarnessResult
        locale="ru"
        open
        scope="machine"
        groups={[
          { kind: 'chats', moved: 410, already: 0, skipped: [{ name: 'a', reason: 'пуст' }] },
        ]}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByText('перенесено: 410 · уже было: 0 · пропущено: 1')).toBeTruthy()
    expect(screen.getByText('пуст')).toBeTruthy()
  })

  test('what will not come over whole is said beside the item, and again in the result', () => {
    const notes = '${ACME_HTTP_KEY:-team} в заголовке Authorization — записано как «team»'
    render(
      <HarnessOffer
        locale="ru"
        open
        offer={{
          scope: 'project',
          project: 'acme',
          groups: [
            { kind: 'mcp', items: [{ name: 'acme-http', source: 'claude', notes: [notes] }] },
          ],
        }}
        expanded={['mcp']}
        onMove={vi.fn()}
        onDecline={vi.fn()}
      />,
    )
    expect(screen.getByText(notes)).toBeTruthy()
    cleanup()
    render(
      <HarnessResult
        locale="ru"
        open
        scope="project"
        groups={[
          {
            kind: 'mcp',
            moved: 1,
            already: 0,
            skipped: [],
            notes: [{ name: 'acme-http', reason: notes }],
          },
        ]}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getByText('acme-http')).toBeTruthy()
    expect(screen.getByText(notes)).toBeTruthy()
  })

  test('two skipped under one name are both listed', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <HarnessResult
        locale="en"
        open
        scope="machine"
        groups={[
          {
            kind: 'chats',
            moved: 1,
            already: 0,
            skipped: [
              { name: 'shop-api · untitled chat', reason: 'the chat file is empty' },
              { name: 'shop-api · untitled chat', reason: 'the chat file is empty' },
            ],
          },
        ]}
        onClose={vi.fn()}
      />,
    )
    expect(screen.getAllByText('shop-api · untitled chat')).toHaveLength(2)
    expect(errors.mock.calls.some((call) => String(call[0]).includes('same key'))).toBe(false)
    errors.mockRestore()
  })
})
