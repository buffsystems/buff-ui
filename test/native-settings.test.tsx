// @vitest-environment jsdom
// Settings on the phone (#656): the demo install shows only where the app offers it (a long press
// on the version reveals it in the app); an install without notices wired shows no row for them.
import { afterEach, expect, test } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import {
  AppSettingsScreen,
  ICON_NAMES,
  InstallSettingsScreen,
  NativeProvider,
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

test('the demo install hides until the app offers it', () => {
  const { rerender } = render(wrap(<AppSettingsScreen version="1.0.0" installs={1} />))
  expect(screen.queryByText('Посмотреть демо')).toBeNull()
  rerender(wrap(<AppSettingsScreen version="1.0.0" installs={1} onDemo={() => undefined} />))
  expect(screen.getByText('Посмотреть демо')).toBeTruthy()
})

test('the installs row says how many, aloud too (#691)', () => {
  render(wrap(<AppSettingsScreen version="1.0.0" installs={2} onInstalls={() => undefined} />))
  expect(screen.getByRole('button', { name: 'Установки: 2' })).toBeTruthy()
})

test('an install shows its notices row only when they are wired', () => {
  const install = {
    id: 'i',
    name: 'Buff',
    kind: 'ce',
    status: { kind: 'online' },
  } as unknown as Install
  const props = {
    install,
    name: 'Buff',
    user: 'ivan',
    phoneName: 'Pixel',
    since: '1 окт',
    fingerprint: 'AB12',
  }
  const { rerender } = render(wrap(<InstallSettingsScreen {...props} />))
  expect(screen.queryByText('Уведомления')).toBeNull()
  rerender(wrap(<InstallSettingsScreen {...props} onNotifications={() => undefined} />))
  expect(screen.getByText('Уведомления')).toBeTruthy()
  // #1311: a person's own computer has no users — no «Подключено как» on its page.
  expect(screen.getByText('Подключено как')).toBeTruthy()
  const { user: _user, ...own } = props
  rerender(wrap(<InstallSettingsScreen {...own} />))
  expect(screen.queryByText('Подключено как')).toBeNull()
})

// #1015: buff.systems no longer serves organisations — an organisation paired there says so and
// offers only its removal: pairing again would lead nowhere.
test('an organisation buff.systems no longer serves offers removal, not pairing again', () => {
  const install = {
    id: 'o',
    name: 'acme',
    kind: 'saas',
    status: { kind: 'orgsGone' },
  } as unknown as Install
  const props = {
    install,
    name: 'acme',
    user: 'ivan',
    phoneName: 'Pixel',
    since: '1 окт',
    fingerprint: 'AB12',
  }
  render(
    wrap(
      <InstallSettingsScreen {...props} onRepair={() => undefined} onRemove={() => undefined} />,
    ),
  )
  expect(screen.getByText('buff.systems больше не обслуживает организации')).toBeTruthy()
  expect(screen.getByText(/подключите свой сервер Buff \(CE\/EE\)/)).toBeTruthy()
  expect(screen.queryByText('Подключить заново')).toBeNull()
  expect(screen.getByText('Удалить с телефона')).toBeTruthy()
})

// #768: a newer app is out — «About» says so and leads to where to get it.
test('«About» names a newer app version and leads to it; none — no row', () => {
  const opened: string[] = []
  const { rerender } = render(wrap(<AppSettingsScreen version="0.23.5" installs={1} />))
  expect(screen.queryByText(/Доступна/)).toBeNull()
  rerender(
    wrap(
      <AppSettingsScreen
        version="0.23.5"
        installs={1}
        update="0.24.1"
        onUpdate={() => opened.push('update')}
      />,
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: /Доступна версия 0\.24\.1/ }))
  expect(opened).toEqual(['update'])
})

// #933: rate, share, write to us and the site — each row only where the app wires it (a build
// from no store has nowhere to rate).
test('«Help and feedback» shows the rows the app wires, and each leads where it says', () => {
  const done: string[] = []
  const { rerender } = render(wrap(<AppSettingsScreen version="1.0.0" installs={1} />))
  expect(screen.queryByText('Помощь и отзывы')).toBeNull()
  expect(screen.queryByText('Оценить приложение')).toBeNull()
  rerender(
    wrap(
      <AppSettingsScreen
        version="1.0.0"
        installs={1}
        onTour={() => done.push('tour')}
        onRate={() => done.push('rate')}
        onShare={() => done.push('share')}
        onSuggest={() => done.push('suggest')}
        onContact={() => done.push('contact')}
        onSite={() => done.push('site')}
      />,
    ),
  )
  for (const name of [
    'Знакомство с Buff',
    'Оценить приложение',
    'Поделиться приложением',
    'Отзыв или предложение',
    'Написать нам',
    'Сайт Buff',
  ])
    fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }))
  expect(done).toEqual(['tour', 'rate', 'share', 'suggest', 'contact', 'site'])
  rerender(wrap(<AppSettingsScreen version="1.0.0" installs={1} onShare={() => undefined} />))
  expect(screen.queryByText('Оценить приложение')).toBeNull()
  expect(screen.getByText('Поделиться приложением')).toBeTruthy()
})
