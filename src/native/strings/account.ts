import { defineStrings } from '../i18n.ts'

/** The person's account and their cloud machine (#964). */
export const S = defineStrings({
  'account.title': { ru: 'Аккаунт', en: 'Account' },
  'account.signedOut': { ru: 'Вход не выполнен', en: 'Not signed in' },
  'account.signIn': { ru: 'Войти', en: 'Sign in' },
  'account.signInTitle': { ru: 'Вход в аккаунт', en: 'Sign in to your account' },
  'account.signInText': {
    ru: 'Ваши чаты, проекты и память — на телефоне, в браузере и на компьютере.',
    en: 'Your chats, projects and memory — on the phone, in the browser and on the computer.',
  },
  // #964: the first screen of the chat's website — what the site is, for a visitor.
  'account.signInSiteText': {
    ru: 'Buff — ИИ-агент, который делает работу: ищет в интернете, пишет код, разбирает файлы.',
    en: 'Buff is an AI agent that does the work: it searches the web, writes code and works through files.',
  },
  'account.login': { ru: 'Эл. почта или логин', en: 'E-mail or username' },
  'account.password': { ru: 'Пароль', en: 'Password' },
  'account.noAccount': { ru: 'Создать аккаунт', en: 'Create an account' },
  'account.codeTitle': { ru: 'Код из письма', en: 'Code from the email' },
  'account.codeText': {
    ru: 'Мы отправили код на {email}. Введите его, чтобы продолжить.',
    en: 'We sent a code to {email}. Enter it to continue.',
  },
  'account.codeTextNoEmail': {
    ru: 'Мы отправили код на вашу почту. Введите его, чтобы продолжить.',
    en: 'We sent a code to your e-mail. Enter it to continue.',
  },
  'account.codeSender': {
    ru: 'Письмо придёт с адреса {sender}.',
    en: 'The e-mail comes from {sender}.',
  },
  'account.code': { ru: 'Код', en: 'Code' },
  // A forgotten password and a code that did not come (#972: FL-05, FL-06).
  'account.forgot': { ru: 'Забыли пароль?', en: 'Forgot your password?' },
  'account.forgotTitle': { ru: 'Новый пароль', en: 'A new password' },
  'account.forgotText': {
    ru: 'Введите эл. почту или логин аккаунта — пришлём код, с ним вы зададите новый пароль.',
    en: 'Enter the account’s e-mail or username — we send a code, and with it you set a new password.',
  },
  'account.forgotSend': { ru: 'Отправить код', en: 'Send the code' },
  'account.newPassword': { ru: 'Новый пароль', en: 'New password' },
  'account.setPassword': { ru: 'Задать пароль', en: 'Set the password' },
  'account.passwordSet': {
    ru: 'Пароль изменён. Войдите с новым паролем.',
    en: 'The password is changed. Sign in with the new one.',
  },
  'account.resend': { ru: 'Отправить код ещё раз', en: 'Send the code again' },
  'account.resendIn': { ru: 'Отправить ещё раз через {time}', en: 'Send again in {time}' },
  'account.resent': { ru: 'Код отправлен ещё раз', en: 'The code was sent again' },
  'account.confirm': { ru: 'Подтвердить', en: 'Confirm' },
  'account.registerTitle': { ru: 'Новый аккаунт', en: 'New account' },
  'account.registerText': {
    ru: 'Один аккаунт — для Buff на телефоне, в браузере и в Buff Code на компьютере.',
    en: 'One account — for Buff on the phone, in the browser and in Buff Code on the computer.',
  },
  'account.email': { ru: 'Эл. почта', en: 'E-mail' },
  'account.newLogin': { ru: 'Логин', en: 'Login' },
  'account.newLoginHint': {
    ru: 'Латинские буквы, цифры и дефис',
    en: 'Latin letters, digits and a hyphen',
  },
  'account.accept': {
    ru: 'Принимаю пользовательское соглашение и политику обработки персональных данных',
    en: 'I accept the user agreement and the personal data policy',
  },
  'account.abroad': {
    ru: 'Даю согласие на передачу моих запросов, файлов и переписки с агентом поставщикам моделей за пределами России',
    en: 'I consent to my requests, files and conversations with the agent going to model providers outside Russia',
  },
  'account.news': {
    ru: 'Даю согласие на письма о возможностях Buff Code. Необязательно, отписаться можно в любом письме',
    en: 'I agree to receive letters about what Buff Code can do. Optional, and every letter has an unsubscribe link',
  },
  'account.agree': { ru: 'Принимаю', en: 'I accept the' },
  'account.and': { ru: 'и', en: 'and the' },
  'account.termsInline': { ru: 'пользовательское соглашение', en: 'user agreement' },
  'account.privacyInline': { ru: 'политику обработки данных', en: 'personal data policy' },
  'account.passwordRule': { ru: 'Не короче 8 символов', en: 'At least 8 characters' },
  'account.showPassword': { ru: 'Показать пароль', en: 'Show the password' },
  'account.hidePassword': { ru: 'Скрыть пароль', en: 'Hide the password' },
  'account.needEmail': {
    ru: 'Укажите почту, например name@example.com',
    en: 'Enter an email, such as name@example.com',
  },
  'account.needLogin': { ru: 'Придумайте логин', en: 'Choose a username' },
  'account.needConsent': {
    ru: 'Для регистрации нужны оба согласия',
    en: 'Both consents are needed to sign up',
  },
  'account.register': { ru: 'Зарегистрироваться', en: 'Sign up' },
  'account.haveAccount': { ru: 'Уже есть аккаунт', en: 'I already have an account' },
  'account.signedInAs': { ru: 'Вы вошли как', en: 'Signed in as' },
  'account.machine': { ru: 'Чаты с Buff', en: 'Chats with Buff' },
  'account.usage': { ru: 'Использование', en: 'Usage' },
  'account.usageHint': {
    ru: 'Окна использования и срок подписки',
    en: 'Usage windows and the subscription term',
  },
  'account.signOut': { ru: 'Выйти', en: 'Sign out' },
  // Deleting one's own account (#764).
  'account.delete': { ru: 'Удалить аккаунт', en: 'Delete the account' },
  'account.deleteTitle': { ru: 'Удаление аккаунта', en: 'Deleting the account' },
  'account.deleteText': {
    ru: 'Аккаунт удалится сразу и навсегда — вместе с чатами Buff, файлами, проектами и памятью. Все устройства выйдут из него. Вернуть ничего не получится.',
    en: 'The account is deleted at once and for good — with Buff’s chats, files, projects and memory. Every device is signed out of it. Nothing can be brought back.',
  },
  'account.deleteComputers': {
    ru: 'Ваши компьютеры с Buff Code и их чаты останутся: они подключены к телефону без аккаунта.',
    en: 'Your computers with Buff Code and their chats stay: they are paired with the phone with no account.',
  },
  'account.deletePaid': {
    ru: 'Подписка оплачена до {date}. Оплаченные дни пропадут вместе с аккаунтом; вопросы о возврате — в поддержку.',
    en: 'The subscription is paid until {date}. The paid days go with the account; ask support about a refund.',
  },
  'account.deleteSend': { ru: 'Отправить код на почту', en: 'Send a code to my e-mail' },
  'account.deleteCancel': { ru: 'Не удалять', en: 'Keep the account' },
  'cloud.wakingFor': {
    ru: 'Прошло {time}. Обычно это меньше минуты.',
    en: '{time} so far. It usually takes under a minute.',
  },
  // The account's devices (#972), in the web client's words.
  'account.devices': { ru: 'Устройства', en: 'Devices' },
  'account.devicesHint': {
    ru: 'Где вы вошли в аккаунт; выход на любом из них',
    en: 'Where you are signed in; sign out on any of them',
  },
  'devices.title': { ru: 'Устройства', en: 'Devices' },
  'devices.lead': {
    ru: 'Телефоны, браузеры и компьютеры, где вы вошли в аккаунт.',
    en: 'The phones, browsers and computers signed in to your account.',
  },
  'devices.failed': { ru: 'Не удалось загрузить устройства', en: 'Could not load the devices' },
  'devices.empty': {
    ru: 'Устройств пока нет: они появятся, когда Buff будет готов к работе.',
    en: 'No devices yet: they appear once Buff is ready.',
  },
  'devices.this': { ru: 'Это устройство', en: 'This device' },
  'devices.unnamed': { ru: 'Устройство без названия', en: 'An unnamed device' },
  'devices.buffcode': { ru: 'Buff Code на компьютере', en: 'Buff Code on a computer' },
  'devices.buffcodeShort': { ru: 'Buff Code', en: 'Buff Code' },
  'devices.lastSeen': { ru: 'Последняя активность: {when}', en: 'Last active: {when}' },
  'devices.since': { ru: 'Вход: {day}', en: 'Signed in: {day}' },
  'devices.signOutOn': { ru: 'Выйти на устройстве «{name}»', en: 'Sign out on «{name}»' },
  'devices.signedOut': {
    ru: 'Устройство «{name}» вышло из аккаунта',
    en: '«{name}» is signed out of the account',
  },
  'devices.oneTitle': { ru: 'Выйти на устройстве «{name}»?', en: 'Sign out on «{name}»?' },
  'devices.mineTitle': { ru: 'Выйти на этом устройстве?', en: 'Sign out on this device?' },
  'devices.oneText': {
    ru: 'Чтобы снова пользоваться аккаунтом на нём, придётся войти заново. Чаты и файлы останутся в аккаунте.',
    en: 'To use the account there again you will sign in anew. Chats and files stay in the account.',
  },
  'devices.all': { ru: 'Выйти на всех устройствах', en: 'Sign out on every device' },
  'devices.allHint': {
    ru: 'И на этом тоже. Чаты и файлы останутся в аккаунте.',
    en: 'On this one too. Chats and files stay in the account.',
  },
  'devices.allTitle': { ru: 'Выйти на всех устройствах?', en: 'Sign out on every device?' },
  'devices.allText': {
    ru: 'Войти заново придётся везде, где вы вошли, — и здесь тоже. Buff Code на компьютерах тоже выйдет. Чаты и файлы останутся в аккаунте.',
    en: 'You will sign in anew everywhere — here too. Buff Code on the computers signs out as well. Chats and files stay in the account.',
  },
  'account.signOutHint': {
    ru: 'Чаты с Buff пропадут с этого устройства. В аккаунте и на других устройствах они останутся.',
    en: 'Chats with Buff leave this device. They stay in the account and on your other devices.',
  },

  'cloud.kind': { ru: 'ИИ-агент', en: 'AI agent' },
  'cloud.waking': { ru: 'Готовится…', en: 'Getting ready…' },
  'cloud.noSubscription': { ru: 'Подписка не активна', en: 'No active subscription' },
  'cloud.blocked': { ru: 'Остановлен оператором', en: 'Stopped by the operator' },
  'cloud.failed': { ru: 'Не запустился', en: 'Failed to start' },
  'cloud.silent': { ru: 'Не отвечает', en: 'Not responding' },
  'cloud.reading': { ru: 'Только чтение', en: 'Read only' },
  'cloud.wakingTitle': { ru: 'Buff готовится к работе', en: 'Buff is getting ready' },
  'cloud.noSubscriptionTitle': { ru: 'Подписка не активна', en: 'No active subscription' },
  'cloud.blockedTitle': { ru: 'Buff остановлен оператором', en: 'Stopped by the operator' },
  'cloud.failedTitle': { ru: 'Buff не запустился', en: 'Buff failed to start' },
  'cloud.silentTitle': { ru: 'Buff не отвечает', en: 'Buff is not responding' },
  'cloud.readingTitle': { ru: 'Период чтения', en: 'Reading period' },
  'cloud.wakingText': {
    ru: 'Когда вы не пишете, Buff отдыхает. Обычно он готов меньше чем за минуту.',
    en: 'Buff rests while you are away. It is usually ready in under a minute.',
  },
  'cloud.noSubscriptionText': {
    ru: 'Buff работает, пока действует подписка. Сейчас она не активна.',
    en: 'Buff works while a subscription is active. There is none now.',
  },
  'cloud.blockedText': {
    ru: 'Оператор сервиса остановил Buff для вашего аккаунта. Если это ошибка, напишите в поддержку.',
    en: 'The service operator stopped Buff for your account. If this is a mistake, write to support.',
  },
  'cloud.failedText': {
    ru: 'Запуск завершился ошибкой. Повторите — если не поможет, напишите в поддержку.',
    en: 'The start ended with an error. Try again — if that does not help, write to support.',
  },
  'cloud.silentText': {
    ru: 'Buff не ответил за отведённое время. Проверьте связь и повторите.',
    en: 'Buff did not answer in time. Check the connection and try again.',
  },
  'cloud.readingText': {
    ru: 'Подписка закончилась. Чаты и файлы открыты для чтения, модели отключены.',
    en: 'The subscription has ended. Chats and files are open for reading, the models are off.',
  },

  'cloudusage.subscription': { ru: 'Подписка', en: 'Subscription' },
  'cloudusage.active': { ru: 'активна', en: 'active' },
  'cloudusage.activeUntil': { ru: 'активна до {date}', en: 'active until {date}' },
  'cloudusage.endedOn': { ru: 'закончилась {date}', en: 'ended on {date}' },
  'cloudusage.ended': { ru: 'закончилась', en: 'ended' },
  'cloudusage.none': { ru: 'не активна', en: 'not active' },
  'cloudusage.blocked': { ru: 'остановлена оператором', en: 'stopped by the operator' },
  'cloudusage.windows': { ru: 'Окна использования', en: 'Usage windows' },
  'cloudusage.window5h': { ru: 'Пять часов', en: 'Five hours' },
  'cloudusage.windowWeek': { ru: 'Неделя', en: 'Week' },
  'cloudusage.used': { ru: 'Использовано {percent}%', en: '{percent}% used' },
  'cloudusage.resets': { ru: 'обновится {time}', en: 'resets {time}' },
  'cloudusage.resetsAt': { ru: 'обновится в {time}', en: 'resets at {time}' },
  'cloudusage.noWindows': {
    ru: 'Окна использования появятся, когда подписка станет активной.',
    en: 'Usage windows appear once a subscription is active.',
  },
  'cloudusage.carry': {
    ru: 'Лимит увеличен на {percent} % — перенесён неизрасходованный остаток прошлых недель.',
    en: 'Limit raised by {percent}% — the unspent remainder of past weeks is carried over.',
  },
  'cloudusage.diskTitle': { ru: 'Диск почти заполнен', en: 'The disk is almost full' },
  'cloudusage.plans': { ru: 'Подробнее о подписке', en: 'About the subscription' },
  'cloudusage.diskText': {
    ru: 'Место под ваши файлы занято на {percent}%. Удалите ненужные, чтобы работа не остановилась.',
    en: '{percent}% of the space for your files is used. Remove files you do not need so the work does not stop.',
  },
  'cloudusage.failedTitle': { ru: 'Не удалось получить данные', en: 'Could not load the data' },
  'cloudusage.failedText': {
    ru: 'Сервис не ответил. Проверьте связь и повторите.',
    en: 'The service did not answer. Check the connection and try again.',
  },
})
