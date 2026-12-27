// @vitest-environment jsdom
// #994: the app opens on a composer. A guest sees on the same screen the way to their own
// computer — connect one, or open one connected; who «send» goes to is a chip in the composer.
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  ICON_NAMES,
  NativeProvider,
  PlansSheet,
  SendChoiceSheet,
  SidebarDrawer,
  StartScreen,
  SubscriptionSheet,
  TargetSheet,
  type IconSet,
  type Install,
} from '../src/native/index.ts'

afterEach(cleanup)

const icons = Object.fromEntries(
  ICON_NAMES.map((name) => [name, () => <span data-icon={name} />]),
) as unknown as IconSet
const wrap = (children: ReactNode) => (
  <NativeProvider icons={icons} locale="ru">
    {children}
  </NativeProvider>
)

const mac: Install = {
  id: 'mac',
  kind: 'machine',
  name: 'Mac mini',
  status: { kind: 'online' },
  attention: 1,
}
const BUFF = { id: 'buff', name: 'Buff' }

test('a guest with nothing connected: the composer, the starters and the card to connect', () => {
  const onConnect = vi.fn()
  const onIdea = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[]}
        value=""
        target={BUFF}
        onConnect={onConnect}
        onIdea={onIdea}
        onSignIn={() => {}}
      />,
    ),
  )
  expect(screen.getByText('Чем займёмся?')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Войти' })).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Подключить свой компьютер'))
  expect(onConnect).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByText('Найти и сравнить'))
  expect(onIdea).toHaveBeenCalledWith('compare', 'Найди и сравни: ')
  // Review M5: no starter needs a file.
  expect(screen.queryByText('Разобрать файл')).toBeNull()
  expect(screen.getByLabelText('Кому: Buff')).toBeTruthy()
  // No commands on the start screen: there is no chat to run one in yet.
  expect(screen.queryByLabelText('Команды')).toBeNull()
})

// #1292: the line is about messages to Buff; a computer's own state is on its row.
test('with no internet the start screen says the message to Buff will go by itself', () => {
  const line = 'Нет интернета — сообщение уйдёт само, когда он появится'
  const show = (target: { id: string; name: string }) =>
    wrap(<StartScreen guest={false} noInternet installs={[mac]} value="Привет" target={target} />)
  const view = render(show(BUFF))
  expect(screen.getByText(line)).toBeTruthy()
  view.rerender(show({ id: 'mac', name: 'Mac mini' }))
  expect(screen.queryByText(line)).toBeNull()
})

test('a connected computer opens in a tap; the send goes to the host', () => {
  const onOpenInstall = vi.fn()
  const onSend = vi.fn()
  const onPickTarget = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[mac]}
        value="Сравни тарифы"
        target={BUFF}
        onOpenInstall={onOpenInstall}
        onSend={onSend}
        onPickTarget={onPickTarget}
      />,
    ),
  )
  expect(screen.queryByLabelText('Подключить свой компьютер')).toBeNull()
  // Review m3: the state in lower case and what waits, in words.
  expect(screen.getByText('на связи · ждёт решения: 1')).toBeTruthy()
  fireEvent.click(screen.getByText('Mac mini'))
  expect(onOpenInstall).toHaveBeenCalledWith('mac')
  fireEvent.click(screen.getByLabelText('Кому: Buff'))
  expect(onPickTarget).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect(onSend).toHaveBeenCalledOnce()
})

test('signed in: the usage meter, no «Войти»; an offline computer says so on the chip', () => {
  const onUsage = vi.fn()
  render(
    wrap(
      <StartScreen
        guest={false}
        usage={{ percent: 42, warn: false }}
        installs={[mac]}
        value=""
        target={{ id: 'mac', name: 'Mac mini', offline: true }}
        onUsage={onUsage}
        onNewChat={() => {}}
      />,
    ),
  )
  expect(screen.queryByRole('button', { name: 'Войти' })).toBeNull()
  fireEvent.click(screen.getByLabelText('Лимит использован на 42%'))
  expect(onUsage).toHaveBeenCalledOnce()
  expect(screen.getByLabelText('Кому: Mac mini · не в сети')).toBeTruthy()
  // Review m13: the pencil only while there is something to start over from.
  expect(screen.queryByLabelText('Новый чат')).toBeNull()
})

test('a computer target: its project over the box; a build with the demo offers it under the card', () => {
  const onDemo = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[]}
        value=""
        target={{ id: 'mac', name: 'Mac mini' }}
        choice={{ project: { name: 'site' } }}
        onDemo={onDemo}
      />,
    ),
  )
  expect(screen.getByLabelText('Кому: Mac mini')).toBeTruthy()
  expect(screen.getByLabelText('Проект: site')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Посмотреть демо' }))
  expect(onDemo).toHaveBeenCalledOnce()
})

// #994, #1074: the project over the box, the model in it — the host names them and opens them.
test('the project and the model: each opens its picker; one not ready is not pressed', () => {
  const onModel = vi.fn()
  const onProject = vi.fn()
  render(
    wrap(
      <StartScreen
        guest={false}
        installs={[mac]}
        value=""
        target={{ id: 'mac', name: 'Mac mini' }}
        choice={{
          project: { name: 'site', onPress: onProject, disabled: true },
          model: { name: 'Claude Sonnet' },
          variant: 'high',
          onModel,
        }}
      />,
    ),
  )
  fireEvent.click(screen.getByLabelText('Модель и размышления: Claude Sonnet · Высокие'))
  expect(onModel).toHaveBeenCalledOnce()
  fireEvent.click(screen.getByLabelText('Проект: site'))
  expect(onProject).not.toHaveBeenCalled()
})

test('a send without the project a computer needs marks the project chip', () => {
  render(
    wrap(
      <StartScreen
        guest={false}
        installs={[mac]}
        value="Почини сборку"
        target={{ id: 'mac', name: 'Mac mini' }}
        choice={{ project: { missing: true } }}
      />,
    ),
  )
  expect(screen.getByLabelText('Проект: —')).toBeTruthy()
  expect(screen.getByText('Нужен проект: в нём будет работать агент')).toBeTruthy()
})

test('no account in the build and nothing connected: the chip connects a computer', () => {
  const onPickTarget = vi.fn()
  render(wrap(<StartScreen guest installs={[]} value="" onPickTarget={onPickTarget} />))
  fireEvent.click(screen.getByLabelText('Подключить компьютер'))
  expect(onPickTarget).toHaveBeenCalledOnce()
  expect(screen.queryByRole('button', { name: 'Войти' })).toBeNull()
})

test('a used-up limit holds the send to Buff, names its window and offers the computer', () => {
  const onSend = vi.fn()
  const onUseComputer = vi.fn()
  render(
    wrap(
      <StartScreen
        guest={false}
        installs={[mac]}
        value="Ещё задача"
        target={BUFF}
        blocked={{ when: 'в 18:30', window: '5h', computer: 'Mac mini' }}
        onSend={onSend}
        onUseComputer={onUseComputer}
      />,
    ),
  )
  expect(screen.getByText('Лимит на 5 часов исчерпан')).toBeTruthy()
  expect(screen.getByText(/снова примет задачи в 18:30/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect(onSend).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Написать на Mac mini' }))
  expect(onUseComputer).toHaveBeenCalledOnce()
})

test('a guest sending to Buff: an account, or the computer with no account', () => {
  const onRegister = vi.fn()
  const onSendToComputer = vi.fn()
  render(
    wrap(
      <SendChoiceSheet
        computer={{ name: 'Mac mini' }}
        onRegister={onRegister}
        onSendToComputer={onSendToComputer}
      />,
    ),
  )
  expect(screen.getByText('Чтобы написать Buff, нужен аккаунт')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
  fireEvent.click(screen.getByRole('button', { name: 'Написать на Mac mini' }))
  expect(screen.getByText('без аккаунта')).toBeTruthy()
  expect(onRegister).toHaveBeenCalledOnce()
  expect(onSendToComputer).toHaveBeenCalledOnce()
  cleanup()
  render(wrap(<SendChoiceSheet />))
  expect(screen.getByRole('button', { name: 'Подключить свой компьютер' })).toBeTruthy()
})

test('the target sheet: Buff needs an account for a guest; a computer does not', () => {
  const onSelect = vi.fn()
  render(
    wrap(<TargetSheet selected="buff" signedIn={false} computers={[mac]} onSelect={onSelect} />),
  )
  expect(screen.getByText(/нужен аккаунт/)).toBeTruthy()
  expect(screen.getByText(/без аккаунта/)).toBeTruthy()
  fireEvent.click(screen.getByText('Mac mini'))
  expect(onSelect).toHaveBeenCalledWith('mac')
  cleanup()
  // Signed in, «без аккаунта» says nothing; a build with no account offers no Buff.
  render(wrap(<TargetSheet selected="mac" signedIn buff={false} computers={[mac]} />))
  expect(screen.queryByText(/без аккаунта/)).toBeNull()
  expect(screen.queryByText('Buff')).toBeNull()
})

test('plans: price a month, the size in Russian counts, the site named and opened', () => {
  const onSite = vi.fn()
  render(
    wrap(
      <PlansSheet
        current="plus"
        onSite={onSite}
        plans={[
          { code: 'base', name: 'Базовый', price: 990, size: 1 },
          { code: 'plus', name: 'Средний', price: 2990, size: 3 },
          { code: 'max', name: 'Старший', price: 9900, size: 10 },
        ]}
      />,
    ),
  )
  expect(screen.getByText('Средний · ваш тариф')).toBeTruthy()
  expect(screen.getByText('В 3 раза больше работы агента')).toBeTruthy()
  expect(screen.getByText('В 10 раз больше работы агента')).toBeTruthy()
  expect(screen.getByText(/2\s990 ₽ в месяц/)).toBeTruthy()
  expect(screen.queryByRole('link')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Открыть buff.systems' }))
  expect(onSite).toHaveBeenCalledOnce()
})

test('a store build: the subscription told without a price and without where to get it', () => {
  const onSendToComputer = vi.fn()
  render(
    wrap(<SubscriptionSheet computer={{ name: 'Mac mini' }} onSendToComputer={onSendToComputer} />),
  )
  expect(screen.getByText('Нужна подписка Buff')).toBeTruthy()
  expect(screen.queryByText(/₽|buff\.systems|тариф/)).toBeNull()
  // Review M9: the work goes on — to the computer (signed in: no «без аккаунта», r2 m2).
  fireEvent.click(screen.getByRole('button', { name: 'Написать на Mac mini' }))
  expect(onSendToComputer).toHaveBeenCalledOnce()
})

const footer = { onHome() {}, onSettings() {}, onAddInstall() {} }

test('the start drawer: chats say where they run; a guest is offered an account', () => {
  const onSelectRecent = vi.fn()
  const onRegister = vi.fn()
  render(
    wrap(
      <SidebarDrawer
        installs={[mac]}
        content={{
          kind: 'start',
          signedIn: true,
          recents: [
            {
              id: 's1',
              title: 'Письмо',
              when: 'вчера',
              place: 'Buff',
              installId: 'cloud',
              projectId: 'home',
            },
          ],
        }}
        onSelectRecent={onSelectRecent}
        {...footer}
      />,
    ),
  )
  expect(screen.getByText('Buff · вчера')).toBeTruthy()
  fireEvent.click(screen.getByText('Письмо'))
  expect(onSelectRecent).toHaveBeenCalledWith('cloud', 'home', 's1')
  // Review m1: the computers are named as on the start screen.
  expect(screen.getByText('Компьютеры')).toBeTruthy()
  // #1007: the «+» by the heading connects a computer; no row for it at the bottom.
  expect(screen.getByRole('button', { name: 'Подключить компьютер' })).toBeTruthy()
  expect(screen.queryByText('Подключить компьютер')).toBeNull()
  cleanup()
  render(
    wrap(
      <SidebarDrawer
        installs={[]}
        content={{ kind: 'start', signedIn: false, recents: [] }}
        onRegister={onRegister}
        {...footer}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
  expect(onRegister).toHaveBeenCalledOnce()
  expect(screen.queryByText('Установки')).toBeNull()
})

// #1036: Buff's whole list is one press from the start drawer — under the few newest chats.
test('the start drawer leads to all chats of Buff — with rows above it or none', () => {
  const onAllSessions = vi.fn()
  render(
    wrap(
      <SidebarDrawer
        installs={[mac]}
        content={{ kind: 'start', signedIn: true, recents: [] }}
        onAllSessions={onAllSessions}
        {...footer}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Все чаты' }))
  expect(onAllSessions).toHaveBeenCalledOnce()
  cleanup()
  // No Buff to open (a guest, a build with no account): no row.
  render(
    wrap(
      <SidebarDrawer
        installs={[mac]}
        content={{ kind: 'start', signedIn: true, recents: [] }}
        {...footer}
      />,
    ),
  )
  expect(screen.queryByRole('button', { name: 'Все чаты' })).toBeNull()
})

// #1008: Buff's projects in the start drawer, as on the web: a row opens its page, «+» makes one.
test('the start drawer lists Buff’s projects; while Buff starts it says so', () => {
  const onOpenProject = vi.fn()
  const onNewProject = vi.fn()
  render(
    wrap(
      <SidebarDrawer
        installs={[]}
        content={{
          kind: 'start',
          signedIn: true,
          recents: [],
          projects: [{ id: 'p', name: 'Магазин', description: 'Продажи к весне', color: 'blue' }],
        }}
        onOpenProject={onOpenProject}
        onNewProject={onNewProject}
        {...footer}
      />,
    ),
  )
  expect(screen.getByText('Продажи к весне')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Магазин' }))
  expect(onOpenProject).toHaveBeenCalledWith('p')
  fireEvent.click(screen.getByRole('button', { name: 'Новый проект' }))
  expect(onNewProject).toHaveBeenCalledOnce()
  cleanup()
  render(
    wrap(
      <SidebarDrawer
        installs={[]}
        content={{
          kind: 'start',
          signedIn: true,
          recents: [],
          projects: [],
          projectsStarting: true,
        }}
        {...footer}
      />,
    ),
  )
  expect(screen.getByText('Загрузка…')).toBeTruthy()
})

// #1007: «?» by «Подключить» opens what connecting a computer is — by the list and by the card.
test('«?» by «Подключить» opens the documentation of connecting a computer', () => {
  const onConnectHelp = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[mac]}
        value=""
        target={BUFF}
        onConnect={() => {}}
        onConnectHelp={onConnectHelp}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Что значит подключить компьютер' }))
  cleanup()
  render(
    wrap(
      <StartScreen
        guest
        installs={[]}
        value=""
        target={BUFF}
        onConnect={() => {}}
        onConnectHelp={onConnectHelp}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Что значит подключить компьютер' }))
  expect(onConnectHelp).toHaveBeenCalledTimes(2)
  cleanup()
  render(wrap(<StartScreen guest installs={[mac]} value="" target={BUFF} />))
  expect(screen.queryByRole('button', { name: 'Что значит подключить компьютер' })).toBeNull()
})

// #993: the operator keeps the starters now. The host's offers stand in place of the built-in
// four: the chip says the short words, the tap hands over the whole request.
test('offers from the host replace the built-in starters', () => {
  const onIdea = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[]}
        value=""
        target={BUFF}
        offers={[
          { id: '7', label: 'Найди лишние подписки', prompt: 'Найди в моей выписке все подписки.' },
          { id: '9', label: 'Спланируй поездку', prompt: 'Спланируй поездку под мои даты.' },
        ]}
        onIdea={onIdea}
      />,
    ),
  )
  expect(screen.queryByText('Найти и сравнить')).toBeNull()
  fireEvent.click(screen.getByText('Спланируй поездку'))
  expect(onIdea).toHaveBeenCalledWith('9', 'Спланируй поездку под мои даты.')
})

test('no offers from the host — the built-in starters stay', () => {
  render(wrap(<StartScreen guest installs={[]} value="" target={BUFF} offers={[]} />))
  expect(screen.getByText('Найти и сравнить')).toBeTruthy()
})

// #1088: while the host has not answered there is nothing to offer yet — no built-in four that
// the host's offers then replace under the person's eyes.
test('offers not known yet — no starters at all, not the built-in ones', () => {
  render(wrap(<StartScreen guest installs={[]} value="" target={BUFF} offers={null} />))
  expect(screen.getByText('Чем займёмся?')).toBeTruthy()
  expect(screen.queryByText('Найти и сравнить')).toBeNull()
})

// #1208: the start screen's box takes files as a chat's does.
test('files are attached on the start screen: «+», the chips and where the caret stands', () => {
  const onAttach = vi.fn()
  const onRemoveAttachment = vi.fn()
  const onSelection = vi.fn()
  render(
    wrap(
      <StartScreen
        guest
        installs={[]}
        value="что тут [Картинка 1]"
        target={BUFF}
        attachments={[{ id: 'a', name: 'IMG_1.HEIC', size: 10, kind: 'image', mark: 1 }]}
        onAttach={onAttach}
        onRemoveAttachment={onRemoveAttachment}
        onSelection={onSelection}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Добавить' }))
  expect(onAttach).toHaveBeenCalledOnce()
  expect(screen.getByText('IMG_1.HEIC')).toBeTruthy()
  fireEvent.click(screen.getByLabelText('Убрать вложение'))
  expect(onRemoveAttachment).toHaveBeenCalledWith('a')
  const box = screen.getByRole<HTMLTextAreaElement>('textbox')
  box.setSelectionRange(3, 3)
  fireEvent.select(box)
  expect(onSelection).toHaveBeenLastCalledWith(3)
})
