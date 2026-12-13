// The words of the invitation mock-ups (#976), Russian and English. Design fixtures only — the
// apps and the mail service own their dictionaries once the design is approved. Every number
// comes from the programme's settings (`P`): the operator changes them in the admin panel.
export type InviteLocale = 'ru' | 'en'

/** The programme's settings as the mock-ups show them: proposals, not agreed numbers. */
export const P = { bonus: 500, price: 990 }

const RU = {
  section: 'Пригласить друга',
  sectionHint: `Скидка ${P.bonus} ₽ вам и другу`,
  // What each side gets
  friendGets: 'Другу',
  friendGetsValue: `Скидка ${P.bonus} ₽`,
  friendGetsNote:
    'На следующую оплату — после первой оплаченной подписки, если друг пришёл по вашей ссылке или коду.',
  youGet: 'Вам',
  youGetValue: `Скидка ${P.bonus} ₽`,
  youGetNote: 'На вашу следующую оплату — за каждого друга, который впервые оплатил подписку.',
  youGetNoPlan: 'На вашу следующую оплату — за каждого друга, который впервые оплатил подписку.',
  // The name
  nameTitle: 'Как вас представить',
  nameLabel: 'Имя и фамилия',
  nameHint:
    'Друг увидит это имя на странице приглашения и в письме. В письме рядом будет начало вашей почты: iv••@gmail.com.',
  nameBad: 'Только буквы, пробел и дефис, до 40 знаков. Названия организаций и служб не подойдут.',
  save: 'Сохранить',
  // Passes
  // The common link
  linkTitle: 'Ваша ссылка',
  linkHint: `Одна на всех, не устаревает. Когда друг впервые оплатит подписку, вы оба получите скидку ${P.bonus} ₽ на следующую оплату.`,
  linkLabel: 'Ссылка-приглашение',
  copyLink: 'Скопировать ссылку',
  copied: 'Скопировано',
  share: 'Поделиться',
  renewLink: 'Сменить ссылку',
  codeLabel: 'Код приглашения',
  codeHint: 'Его можно назвать вслух: друг введёт код при регистрации в приложении.',
  // The letter
  mailTitle: 'Пригласить письмом',
  mailHint: 'Отправим одно письмо, где вы названы пригласившим. Напоминаний не будет.',
  emailLabel: 'Почта друга',
  emailPlaceholder: 'friend@example.com',
  consent: 'Отправляя письмо, вы подтверждаете, что друг не против его получить.',
  send: 'Отправить приглашение',
  sent: 'Готово. Отправим письмо на anna@example.com, если этот человек ещё не с нами и не отказался от приглашений.',
  emailBad: 'Проверьте адрес: в нём ошибка',
  emailOwn: 'Это ваш собственный адрес',
  emailRepeat: 'Вы уже приглашали этот адрес 10 декабря. Второе письмо отправить нельзя.',
  failed: 'Не получилось отправить: нет связи с сервисом. Попробуйте ещё раз.',
  retry: 'Повторить',
  dayLimit: 'На сегодня письма закончились. Ссылкой можно делиться и без письма.',
  // The list
  listTitle: 'Ваши приглашения',
  listEmpty: 'Пока никого. Приглашённые появятся здесь.',
  stSent: 'Приглашён письмом',
  stJoined: 'Регистрация пройдена',
  stPaid: 'Подписка оформлена',
  reward: `Скидка ${P.bonus} ₽ вам`,
  rewardTotal: (n: number) =>
    `Ваши скидки: ${n} × ${P.bonus} ₽. На каждую оплату — одна скидка, по очереди.`,
  rewardPending: (n: number) =>
    `Ваши скидки: ${n} × ${P.bonus} ₽. Сработает при вашей следующей оплате подписки.`,
  friendByLink: 'Друг по ссылке',
  showMore: (n: number) => `Показать ещё ${n}`,
  // Terms
  rulesTitle: 'Условия',
  rules: [
    'Приглашение засчитывается, если друг впервые регистрируется в Buff по вашей ссылке или коду — или вводит ваш код до первой оплаты.',
    `Когда друг впервые оплатил подписку, вы оба получаете скидку ${P.bonus} ₽ на следующую оплату. До оплаты ничего не начисляется.`,
    'На одну оплату действует одна скидка. Если скидок несколько, они применяются по очереди, к каждой следующей оплате.',
    'Скидка не выплачивается деньгами.',
    'Свой адрес и его варианты приглашать нельзя.',
    'Мы можем изменить условия и отозвать скидки, полученные с нарушением.',
  ],
  rulesFull: 'Полные правила',
  haveCode: 'Вас кто-то пригласил?',
  haveCodeHint: `Введите код друга до первой оплаты — после неё вы оба получите скидку ${P.bonus} ₽ на следующую.`,
  enterCode: 'Ввести код',
  off: 'Приглашения сейчас приостановлены: ссылка и письма недоступны. Выданные скидки остаются в силе.',
  menuInvite: 'Пригласить друга',
  settings: 'Настройки',
  account: 'Аккаунт',
  look: 'Оформление',
  usage: 'Расход и подписка',
  about: 'О приложении',
  // The share text and the link's preview in a messenger
  shareText: `Попробуй Buff — ИИ-помощник, который делает задачи сам. По моей ссылке после первой оплаты дадут скидку ${P.bonus} ₽ на следующую:`,
  ogTitle: (name: string) => `${name} приглашает вас в Buff`,
  ogDesc: `Скидка ${P.bonus} ₽ на вторую оплату. ИИ-помощник с собственным компьютером в облаке.`,
  ogSite: 'code.buff.systems',
  // The invitation page
  pageTitle: (name: string) => `${name} приглашает вас в Buff`,
  pageGift: `Зарегистрируйтесь по этому приглашению: после первой оплаты подписки вы получите скидку ${P.bonus} ₽ на следующую.`,
  pageNoGift: `Buff работает по подписке, от ${P.price} ₽ в месяц. После регистрации мы расскажем, как её оформить.`,
  pageSees: (name: string) =>
    `${name} увидит, что вы зарегистрировались, а позже — что оформили подписку.`,
  pitchTitle: 'Что такое Buff',
  pitch:
    'ИИ-помощник с собственным компьютером в облаке. Он не только отвечает, но и делает: собирает презентации и таблицы, ищет в интернете, рисует картинки, разбирает почту и файлы.',
  pitchPoints: [
    'Начали на компьютере, продолжили в телефоне',
    'Помнит важное о вас и ваших задачах',
    'Сильные модели в одной подписке',
  ],
  accept: 'Принять приглашение',
  haveAccount: 'У меня уже есть аккаунт',
  apps: 'Приложения',
  appsCode: 'Ставите приложение? При регистрации введите в нём этот код:',
  appStore: 'App Store',
  googlePlay: 'Google Play',
  ruStore: 'RuStore',
  desktop: 'Для компьютера',
  regTitle: 'Регистрация',
  regInvitedGift: (name: string) =>
    `Вас приглашает ${name}. После первой оплаты подписки вы получите скидку ${P.bonus} ₽ на следующую.`,
  regEmail: 'Почта',
  regPassword: 'Пароль',
  regCode: 'Код приглашения',
  regCodeHint: 'Необязательно. Если друг дал вам код, введите его.',
  regCodeBad:
    'Код не найден. Аккаунт будет создан без приглашения; код можно ввести позже в настройках.',
  regCodeOk: (name: string) =>
    `Вас приглашает ${name}. После первой оплаты подписки вы получите скидку ${P.bonus} ₽ на следующую.`,
  regSubmit: 'Создать аккаунт',
  // Notices to the inviter
  // The letter
  mailSubject: (name: string) => `${name} приглашает вас в Buff`,
  mailFrom: 'Buff',
  mailHeading: (name: string) => `${name} приглашает вас попробовать Buff`,
  mailIntro: (name: string) =>
    `${name} пользуется Buff и приглашает вас. Зарегистрируйтесь по этому приглашению: после первой оплаты подписки вы получите скидку ${P.bonus} ₽ на следующую.`,
  mailShort:
    'Buff — ИИ-помощник с собственным компьютером в облаке: готовит презентации и таблицы, ищет в интернете, рисует картинки.',
  mailWhy: (name: string, masked: string) =>
    `Это письмо отправлено по просьбе пользователя ${name} (${masked}), который указал ваш адрес. Напоминаний не будет. Ваш адрес мы не используем ни для чего другого и через 30 дней удалим, оставив только обезличенную отметку. Отказаться от приглашений — по ссылке ниже.`,
  mailOperator:
    'Оператор сервиса: ООО «НК-технолоджис», ИНН 0000000000, ОГРН 0000000000000, адрес — на странице «Контакты». Удалить адрес сразу: privacy@buff.systems.',
  mailStop: 'Больше не получать приглашения',
  mailPolicy: 'Политика обработки персональных данных',
  mailRules: 'Правила приглашений',
  mailLinkNote: 'Если кнопка не работает, скопируйте ссылку в браузер:',
  // Admin
  admTitle: 'Приглашения',
  admLead: 'Кто кого пригласил, кто оформил подписку, какие скидки выданы и что можно отозвать.',
  admSearch: 'Логин или почта',
  admInvitee: 'Пользователь',
  admInviter: 'Пригласил',
  admVia: 'Канал',
  admRegistered: 'Регистрация',
  admPaid: 'Первая оплата',
  admActions: 'Действия',
  admLetter: 'письмо',
  admLink: 'ссылка',
  admCode: 'код',
  admRevokeReward: 'Отозвать скидку',
  admShown: 'Показаны 1–4 из 21',
  admNext: 'Дальше',
  admSettings: 'Настройки программы',
  admSettingsNote:
    'Новые числа действуют на скидки, выданные после сохранения. Уже выданное не меняется.',
  admOn: 'Приглашения включены',
  admOnHint:
    'Выключено: ссылка и письмо у пользователей скрыты, письма не уходят. Кто пригласил, записывается по-прежнему, скидки за оплаты выдаются как обычно.',
  admRewardDays: 'Скидка каждому за первую оплату друга, ₽',
  admLettersDay: 'Писем в сутки от одного человека',
  admSaved: 'Изменил admin 10.12.2026 14:02',
  admStats: ['Писем отправлено', 'Зарегистрировались', 'Оформили подписку', 'Выдано скидок, ₽'],
  admAside: 'Отказов от писем: 3 · Скидок ещё не использовано: 7',
  admPayTitle: 'Подписка: anna.k',
  admPayPlan: 'План',
  admPayUntil: 'Действует до',
  admPayPaidHint: (who: string) =>
    `Первая оплата приглашённого: он и ${who} получат скидку ${P.bonus} ₽ на следующую оплату.`,
  admPaySave: 'Включить подписку',
  copy: 'Скопировать',
  nameMissing:
    'Укажите имя и фамилию: без них друг не поймёт, кто его зовёт, и письмо отправить нельзя.',
  admTabInvited: 'Приглашённые',
  admTabLetters: 'Письма',
  admTabInviters: 'Пригласившие',
  admGrant: 'Выдать скидку',
  admRevoked: (d: string) => `отозвано admin ${d}`,
  admPassPlanOptions: ['Базовый', 'Средний', 'Старший'],
  admPayKind: 'Что это',
  admPayKinds: ['Оплата', 'Подарок', 'Тест', 'Перенос срока'],
  admPayKindMissing: 'Выберите, что это: от этого зависит награда пригласившему.',
  rewardWaits: `Скидка ${P.bonus} ₽ вам`,
  sideBadge: `−${P.bonus} ₽`,
  regRemembered: (name: string) =>
    `Вы открывали приглашение: вас приглашает ${name}. После первой оплаты подписки вы получите скидку ${P.bonus} ₽ на следующую.`,
  regRemove: 'Убрать',
  admBonus: 'Скидки',
  admBonusBoth: (d: string) => `по ${P.bonus} ₽ обоим, ${d}`,
  admBonusWait: `по ${P.bonus} ₽ обоим; пригласивший свою использовал`,
  admKeepDays: 'Сколько дней браузер помнит открытую ссылку',
  rowBoth: `Скидка ${P.bonus} ₽ вам и другу`,
  admPayDiscount: `У пользователя скидка ${P.bonus} ₽ за приглашение: к оплате ${P.price - P.bonus} ₽ вместо ${P.price} ₽. Скидка будет списана.`,
}

const EN: typeof RU = {
  section: 'Invite a friend',
  sectionHint: `${P.bonus} ₽ off for you and your friend`,
  friendGets: 'Your friend',
  friendGetsValue: `${P.bonus} ₽ off`,
  friendGetsNote:
    'On the next payment — after the first paid subscription, if the friend came by your link or code.',
  youGet: 'You',
  youGetValue: `${P.bonus} ₽ off`,
  youGetNote:
    'On your next payment — for every friend who pays for a subscription for the first time.',
  youGetNoPlan:
    'On your next payment — for every friend who pays for a subscription for the first time.',
  nameTitle: 'How to introduce you',
  nameLabel: 'First and last name',
  nameHint:
    'Your friend sees this name on the invitation page and in the email. The email also shows the start of your address: iv••@gmail.com.',
  nameBad:
    'Letters, spaces and hyphens only, up to 40 characters. Names of organisations and services are not accepted.',
  save: 'Save',
  linkTitle: 'Your link',
  linkHint: `One for everybody, never expires. When a friend first pays for a subscription, you both get ${P.bonus} ₽ off the next payment.`,
  linkLabel: 'Invitation link',
  copyLink: 'Copy link',
  copied: 'Copied',
  share: 'Share',
  renewLink: 'Change link',
  codeLabel: 'Invitation code',
  codeHint: 'Easy to say aloud: your friend types it when signing up in the app.',
  mailTitle: 'Invite by email',
  mailHint: 'We send one email that names you as the inviter. No reminders.',
  emailLabel: "Friend's email",
  emailPlaceholder: 'friend@example.com',
  consent: 'By sending, you confirm your friend does not mind getting this email.',
  send: 'Send invitation',
  sent: 'Done. We will email anna@example.com if this person is not with us yet and has not opted out of invitations.',
  emailBad: 'Check the address: it has a mistake',
  emailOwn: 'This is your own address',
  emailRepeat: 'You already invited this address on December 10. A second email cannot be sent.',
  failed: 'Could not send: the service is unreachable. Try again.',
  retry: 'Retry',
  dayLimit: 'No more emails today. The link can be shared without an email.',
  listTitle: 'Your invitations',
  listEmpty: 'Nobody yet. Invited friends will appear here.',
  stSent: 'Invited by email',
  stJoined: 'Signed up',
  stPaid: 'Subscribed',
  reward: `${P.bonus} ₽ off for you`,
  rewardTotal: (n: number) =>
    `Your discounts: ${n} × ${P.bonus} ₽. One discount per payment, in turn.`,
  rewardPending: (n: number) =>
    `Your discounts: ${n} × ${P.bonus} ₽. It applies to your next subscription payment.`,
  friendByLink: 'Friend by link',
  showMore: (n) => `Show ${n} more`,
  rulesTitle: 'Terms',
  rules: [
    'An invitation counts when a friend signs up to Buff for the first time with your link or code — or enters your code before their first payment.',
    `When the friend first pays for a subscription, you both get ${P.bonus} ₽ off the next payment. Nothing is given before the payment.`,
    'One discount applies to one payment. Several discounts are used in turn, one for each next payment.',
    'A discount is not paid out in money.',
    'You cannot invite your own address or its variants.',
    'We may change the terms and revoke discounts obtained by breaking them.',
  ],
  rulesFull: 'Full rules',
  haveCode: 'Did somebody invite you?',
  haveCodeHint: `Enter your friend's code before your first payment — after it you both get ${P.bonus} ₽ off the next one.`,
  enterCode: 'Enter code',
  off: 'Invitations are paused: the link and emails are unavailable. Discounts already given stay valid.',
  menuInvite: 'Invite a friend',
  settings: 'Settings',
  account: 'Account',
  look: 'Appearance',
  usage: 'Usage and plan',
  about: 'About',
  shareText: `Try Buff — an AI assistant that gets tasks done by itself. With my link you get ${P.bonus} ₽ off your second payment:`,
  ogTitle: (name) => `${name} invites you to Buff`,
  ogDesc: `${P.bonus} ₽ off your second payment. An AI assistant with its own computer in the cloud.`,
  ogSite: 'code.buff.systems',
  pageTitle: (name) => `${name} invites you to Buff`,
  pageGift: `Sign up with this invitation: after your first subscription payment you get ${P.bonus} ₽ off the next one.`,
  pageNoGift: `Buff is a subscription service, from ${P.price} ₽ a month. After you sign up we will explain how to subscribe.`,
  pageSees: (name: string) =>
    `${name} will see that you signed up and, later, that you subscribed.`,
  pitchTitle: 'What Buff is',
  pitch:
    'An AI assistant with its own computer in the cloud. It does not just answer, it does the work: builds slides and spreadsheets, searches the web, draws pictures, sorts mail and files.',
  pitchPoints: [
    'Start on a computer, continue on your phone',
    'Remembers what matters about you and your tasks',
    'Strong models in one subscription',
  ],
  accept: 'Accept invitation',
  haveAccount: 'I already have an account',
  apps: 'Apps',
  appsCode: 'Installing the app? Enter this code in it when signing up:',
  appStore: 'App Store',
  googlePlay: 'Google Play',
  ruStore: 'RuStore',
  desktop: 'For a computer',
  regTitle: 'Sign up',
  regInvitedGift: (name: string) =>
    `${name} invites you. After your first subscription payment you get ${P.bonus} ₽ off the next one.`,
  regEmail: 'Email',
  regPassword: 'Password',
  regCode: 'Invitation code',
  regCodeHint: 'Optional. If a friend gave you a code, enter it.',
  regCodeBad:
    'Code not found. The account will be created without an invitation; you can enter a code later in settings.',
  regCodeOk: (name: string) =>
    `${name} invites you. After your first subscription payment you get ${P.bonus} ₽ off the next one.`,
  regSubmit: 'Create account',
  mailSubject: (name) => `${name} invites you to Buff`,
  mailFrom: 'Buff',
  mailHeading: (name) => `${name} invites you to try Buff`,
  mailIntro: (name: string) =>
    `${name} uses Buff and invites you. Sign up with this invitation: after your first subscription payment you get ${P.bonus} ₽ off the next one.`,
  mailShort:
    'Buff is an AI assistant with its own computer in the cloud: it builds slides and spreadsheets, searches the web, draws pictures.',
  mailWhy: (name: string, masked: string) =>
    `This email was sent at the request of the user ${name} (${masked}), who gave us your address. There will be no reminders. We use your address for nothing else and delete it in 30 days, keeping only an anonymous mark. To opt out of invitations, use the link below.`,
  mailOperator:
    'Service operator: NK-Technologies LLC, INN 0000000000, OGRN 0000000000000, address on the Contacts page. To delete the address now: privacy@buff.systems.',
  mailStop: 'Stop receiving invitations',
  mailPolicy: 'Personal data policy',
  mailRules: 'Invitation rules',
  mailLinkNote: 'If the button does not work, copy the link into your browser:',
  admTitle: 'Invitations',
  admLead: 'Who invited whom, who subscribed, which discounts were given and what can be revoked.',
  admSearch: 'Login or email',
  admInvitee: 'User',
  admInviter: 'Invited by',
  admVia: 'Channel',
  admRegistered: 'Signed up',
  admPaid: 'First payment',
  admActions: 'Actions',
  admLetter: 'email',
  admLink: 'link',
  admCode: 'code',
  admRevokeReward: 'Revoke discount',
  admShown: 'Showing 1–4 of 21',
  admNext: 'Next',
  admSettings: 'Program settings',
  admSettingsNote:
    'New numbers apply to discounts given after saving. What is already given does not change.',
  admOn: 'Invitations are on',
  admOnHint:
    'Off: the link and the email are hidden from users, no emails go out. The inviter is still recorded, and discounts for payments are given as usual.',
  admRewardDays: 'Discount for each on the friend’s first payment, ₽',
  admLettersDay: 'Emails a day from one person',
  admSaved: 'Changed by admin on Dec 10, 2026, 14:02',
  admStats: ['Emails sent', 'Signed up', 'Subscribed', 'Discounts given, ₽'],
  admAside: 'Email opt-outs: 3 · Discounts not used yet: 7',
  admPayTitle: 'Subscription: anna.k',
  admPayPlan: 'Plan',
  admPayUntil: 'Valid until',
  admPayPaidHint: (who: string) =>
    `First payment of an invited user: they and ${who} get ${P.bonus} ₽ off the next payment.`,
  admPaySave: 'Enable subscription',
  copy: 'Copy',
  nameMissing:
    'Add your first and last name: without them your friend cannot tell who is inviting, and the email cannot be sent.',
  admTabInvited: 'Invited',
  admTabLetters: 'Emails',
  admTabInviters: 'Inviters',
  admGrant: 'Give discount',
  admRevoked: (d: string) => `revoked by admin ${d}`,
  admPassPlanOptions: ['Basic', 'Plus', 'Max'],
  admPayKind: 'What this is',
  admPayKinds: ['Payment', 'Gift', 'Test', 'Date shift'],
  admPayKindMissing: 'Choose what this is: the reward of the inviter depends on it.',
  rewardWaits: `${P.bonus} ₽ off for you`,
  sideBadge: `−${P.bonus} ₽`,
  regRemembered: (name: string) =>
    `You opened an invitation: ${name} invites you. After your first subscription payment you get ${P.bonus} ₽ off the next one.`,
  regRemove: 'Remove',
  admBonus: 'Discounts',
  admBonusBoth: (d: string) => `${P.bonus} ₽ each, ${d}`,
  admBonusWait: `${P.bonus} ₽ each; the inviter has used theirs`,
  admKeepDays: 'Days the browser remembers an opened link',
  rowBoth: `${P.bonus} ₽ off for you and your friend`,
  admPayDiscount: `The user has ${P.bonus} ₽ off for an invitation: ${P.price - P.bonus} ₽ to pay instead of ${P.price} ₽. The discount will be used up.`,
}

export type InviteWords = typeof RU

export function inviteWords(locale: string | undefined): InviteWords {
  return locale === 'en' ? EN : RU
}

/** Dates of the samples, in the reader's language. */
export function sampleDates(locale: string | undefined) {
  const en = locale === 'en'
  return {
    d12: en ? 'December 12' : '12 декабря',
    d10: en ? 'December 10' : '10 декабря',
    d3: en ? 'December 3' : '3 декабря',
    n28: en ? 'November 28' : '28 ноября',
    n20: en ? 'November 20' : '20 ноября',
    short: (d: string) =>
      en
        ? d.replace(
            /^(\d\d)\.(\d\d)\.2026$/,
            (_, a, b) =>
              `${['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(b)]} ${Number(a)}`,
          )
        : d,
  }
}

export const NAME = { ru: 'Иван Петров', en: 'Ivan Petrov' }
export const inviterName = (locale: string | undefined) => (locale === 'en' ? NAME.en : NAME.ru)
export const LINK = 'https://code.buff.systems/i/K7QM-4TXD'
export const CODE = 'K7QM-4TXD'
