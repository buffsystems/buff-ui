// #1074: one composer for the phone, the web and the desktop window — what it shows and with what
// words is decided here, once; each face only draws the answer.
import { expect, test } from 'vitest'
import { composerView, type ChatChoice } from '../src/shared/composer.ts'

const view = (choice: ChatChoice, locale: 'ru' | 'en' = 'ru', disabled = false) =>
  composerView(choice, locale, { disabled })
const models = [
  { id: 'flash', name: 'deepseek-v4.1-flash', hint: 'litellm' },
  { id: 'kimi', name: 'kimi-k3' },
]

test('nothing chosen — nothing shown over the box or in its row', () => {
  const v = view({})
  expect(v.target).toBeUndefined()
  expect(v.project).toBeUndefined()
  expect(v.projectNeeded).toBeUndefined()
  expect(v.model).toBeUndefined()
  expect(v.work).toBeUndefined()
  expect(v.mode).toBeUndefined()
  expect(v.sheet.rows).toEqual([])
})

test('where the message goes: Buff, a computer (offline said), or a computer to connect', () => {
  expect(view({ target: { kind: 'buff', name: 'Buff' } }).target).toEqual({
    kind: 'buff',
    label: 'Buff',
    spoken: 'Кому: Buff',
  })
  expect(
    view({ target: { kind: 'computer', name: 'Mac mini', offline: true } }).target?.label,
  ).toBe('Mac mini · не в сети')
  expect(view({ target: { kind: 'connect' } }, 'en').target).toEqual({
    kind: 'connect',
    label: 'Connect a computer',
    spoken: 'Connect a computer',
  })
})

test('the project: its name, or a call to choose one; marked only when missing for a send', () => {
  expect(view({ project: { name: 'site' } }).project).toEqual({
    label: 'site',
    spoken: 'Проект: site',
    error: false,
    disabled: false,
  })
  const missing = view({ project: { missing: true } })
  expect(missing.project).toEqual({
    label: 'Выберите проект',
    spoken: 'Проект: —',
    error: true,
    disabled: false,
  })
  expect(missing.projectNeeded).toBe('Нужен проект: в нём будет работать агент')
  const chosen = view({ project: { name: 'site', missing: true } })
  expect(chosen.project?.error).toBe(false)
  expect(chosen.projectNeeded).toBeUndefined()
})

test('the model chip: the model and a picked thinking; the default thinking is not named', () => {
  const chip = (variant?: string) =>
    view({
      model: { name: 'Сбалансированная' },
      onModel: () => {},
      ...(variant ? { variant } : {}),
    }).model
  expect(chip('high')?.label).toBe('Сбалансированная · Высокие')
  expect(chip('high')?.spoken).toBe('Модель и размышления: Сбалансированная · Высокие')
  expect(chip('default')?.label).toBe('Сбалансированная')
  expect(chip()?.label).toBe('Сбалансированная')
  expect(view({ model: {}, onModel: () => {} }).model?.label).toBe('Выберите модель')
})

test('the model chip opens the sheet where there is a list, else hands the press on; with neither it is off', () => {
  expect(view({ model: { name: 'x' }, models }).model).toMatchObject({
    sheet: true,
    disabled: false,
  })
  expect(view({ model: { name: 'x' }, onModel: () => {} }).model).toMatchObject({
    sheet: false,
    disabled: false,
  })
  expect(view({ model: { name: 'x' } }).model?.disabled).toBe(true)
  expect(view({ model: { name: 'x' }, models, modelDisabled: true }).model?.disabled).toBe(true)
  expect(view({ model: { name: 'x' }, models }, 'ru', true).model?.disabled).toBe(true)
})

test('the sheet: the rows the choice offers, in one order, each with its value and options', () => {
  const v = view({
    model: { id: 'flash', name: 'deepseek-v4.1-flash' },
    models,
    variants: ['low', 'high'],
    onPickVariant: () => {},
    context: { tokens: 0, window: 500_000 },
    onPickContext: () => {},
    agents: [
      { id: 'build', name: 'build' },
      { id: 'reviewer', name: 'reviewer' },
    ],
    agent: 'build',
    onPickAgent: () => {},
    onDetails: () => {},
  })
  expect(v.sheet.title).toBe('Модель')
  expect(v.sheet.models).toEqual(models)
  expect(v.sheet.current).toBe('flash')
  const [thinking, context, agent, details] = v.sheet.rows
  expect(thinking).toMatchObject({
    id: 'thinking',
    title: 'Режим размышлений',
    value: 'По умолчанию',
    current: 'default',
  })
  expect(thinking?.options?.map((o) => o.id)).toEqual(['default', 'low', 'high'])
  expect(thinking?.options?.[2]).toEqual({
    id: 'high',
    title: 'Высокие',
    hint: 'Думает дольше — лучше на сложных задачах, медленнее',
  })
  expect(context).toMatchObject({
    id: 'context',
    title: 'Окно контекста',
    value: 'Максимум модели · 500k',
    current: '0',
  })
  expect(context?.options?.[0]?.id).toBe('0')
  expect(context?.options?.at(-1)?.id).toBe('custom')
  expect(agent).toMatchObject({ id: 'agent', title: 'Агент', value: 'build', current: 'build' })
  expect(agent?.options?.map((o) => o.id)).toEqual(['build', 'reviewer'])
  expect(details).toEqual({ id: 'details', title: 'О чате' })
})

test('a model with no thinking modes, no agents of the person — no such rows', () => {
  const v = view({
    model: { name: 'x' },
    models,
    variants: [],
    onPickVariant: () => {},
    agents: [],
    onPickAgent: () => {},
  })
  expect(v.sheet.rows).toEqual([])
})

test('the work mode: the modes offered, the one in force among them; one mode alone — no icon', () => {
  const w = view({ work: 'plan', works: ['work', 'setup'] }).work
  expect(w?.label).toBe('Режим работы')
  expect(w?.value).toBe('plan')
  expect(w?.options.map((o) => o.id)).toEqual(['work', 'plan', 'setup'])
  expect(w?.options[1]).toEqual({
    id: 'plan',
    title: 'План',
    hint: 'Агент только читает и пишет план',
  })
  expect(view({ work: 'work', works: ['work'] }).work).toBeUndefined()
})

test('the permissions: three modes; custom rules only where they are in force', () => {
  const m = view({ mode: 'edit' }, 'en').mode
  expect(m?.label).toBe('Permission mode')
  expect(m?.options.map((o) => o.id)).toEqual(['ask', 'edit', 'full'])
  expect(view({ mode: 'custom' }).mode?.options.map((o) => o.id)).toEqual([
    'custom',
    'ask',
    'edit',
    'full',
  ])
  expect(view({ mode: 'custom' }).mode?.options[0]).toEqual({ id: 'custom', title: 'Свои правила' })
})

test('a work mode not known yet is shown and takes no press', () => {
  expect(view({ work: 'work', works: ['work', 'plan'], workDisabled: true }).work?.disabled).toBe(
    true,
  )
  expect(view({ work: 'work', works: ['work', 'plan'] }).work?.disabled).toBeUndefined()
})

test('the sheet ends with the actions the host has: the chat’s details, managing the models', () => {
  const rows = view({ model: { name: 'x' }, models, onDetails: () => {}, onManageModels: () => {} })
    .sheet.rows
  expect(rows).toEqual([
    { id: 'details', title: 'О чате' },
    { id: 'manage', title: 'Управление моделями' },
  ])
})
