import type { Meta, StoryObj } from '@storybook/react-vite'
import { View } from 'react-native'
import {
  AssistantTurn,
  Avatar,
  Badge,
  Button,
  Callout,
  Card,
  Chip,
  ChipRow,
  CodeInput,
  DiffView,
  EmptyState,
  Field,
  IconButton,
  Input,
  KeyValue,
  Prose,
  QrPlaceholder,
  Row,
  RowGroup,
  SasCode,
  Screen,
  SectionHeader,
  Segmented,
  SelectField,
  Skeleton,
  StatusDot,
  TabBar,
  Terminal,
  Text,
  Toast,
  TopBar,
  UserTurn,
} from '../../src/native/index.ts'
import { FORMULA_ANSWER, FORMULA_ANSWER_OPEN } from '../formula-sample.ts'
import { withPhone } from './PhoneFrame.tsx'

const meta = {
  title: 'Mobile/Primitives',
  decorators: [withPhone],
  parameters: { layout: 'centered' },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Buttons, badges, chips, status dots — the controls every screen is built from. */
export const Controls: Story = {
  render: () => (
    <>
      <TopBar
        title="Примитивы"
        subtitle="Controls"
        onBack={() => {}}
        actions={<IconButton icon="search" label="Поиск" />}
      />
      <Screen padded>
        <SectionHeader title="Кнопки" />
        <View style={{ gap: 8 }}>
          <Button variant="primary" leadingIcon="plus" block>
            Основное действие
          </Button>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Button>Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive" size="sm">
              Удалить
            </Button>
            <Button loading>Ждём</Button>
          </View>
        </View>
        <SectionHeader title="Бейджи и чипы" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Badge tone="info">в работе</Badge>
          <Badge tone="ok" icon="check">
            готов
          </Badge>
          <Badge tone="warn">ожидает</Badge>
          <Badge tone="crit">ошибка</Badge>
          <Badge>3</Badge>
          <StatusDot tone="ok" pulse />
          <StatusDot tone="crit" />
        </View>
        <ChipRow>
          <Chip selected count={12}>
            Все
          </Chip>
          <Chip icon="user" count={3}>
            Мои
          </Chip>
          <Chip>Ждут решения</Chip>
          <Chip>Выполнены</Chip>
        </ChipRow>
        <Segmented
          options={[
            { id: 'd', label: 'День' },
            { id: 'w', label: 'Неделя' },
            { id: 'm', label: 'Месяц' },
          ]}
          value="w"
        />
        <SectionHeader title="Аватары" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Avatar name="Анна Громова" />
          <Avatar name="Pavel K" />
          <Avatar name="Buff Code · ноутбук" icon="cpu" />
          <Avatar name="buff-demo" icon="server" />
        </View>
        <Toast tone="ok">Сохранено</Toast>
      </Screen>
    </>
  ),
}

/** Forms, rows and cards. */
export const FormsAndLists: Story = {
  render: () => (
    <>
      <TopBar title="Формы и списки" />
      <Screen padded>
        <Field label="Ссылка на установку" hint="Скопируйте из кабинета" required>
          <Input icon="link" placeholder="https://…" />
        </Field>
        <Field label="Код" error="Код не найден или истёк">
          <CodeInput value="7KQ2" invalid />
        </Field>
        <Field label="Проект" required>
          <SelectField icon="folderGit" placeholder="Выберите проект" />
        </Field>
        <Field label="Модель" required>
          <SelectField icon="cpu" placeholder="Выберите модель" value="claude-fable-5-1" />
        </Field>
        <RowGroup title="Установки">
          <Row
            leading={<StatusDot tone="ok" />}
            title="Acme · buff.systems"
            subtitle="На связи"
            chevron
            onPress={() => {}}
          />
          <Row
            leading={<StatusDot tone="warn" />}
            title="CE · офис"
            subtitle="Недоступна с 14:20"
            chevron
            onPress={() => {}}
          />
          <Row icon="trash" title="Удалить установку" destructive onPress={() => {}} />
        </RowGroup>
        <Card>
          <KeyValue label="Версия" value="v0.21.5" />
          <KeyValue label="Отпечаток" value="a9f3 11c0 7e2b" mono />
        </Card>
        <Callout tone="warn" title="Служба не запущена">
          Телефон не увидит машину, пока служба Buff Code остановлена.
        </Callout>
        <View style={{ gap: 8 }}>
          <Skeleton width="60%" />
          <Skeleton />
          <Skeleton width="80%" />
        </View>
      </Screen>
      <TabBar
        items={[
          { id: 'dev', label: 'Разработка', icon: 'inbox', badge: 2 },
          { id: 'ask', label: 'Спросить', icon: 'circleHelp' },
          { id: 'review', label: 'Ревью', icon: 'gitPullRequest' },
          { id: 'more', label: 'Ещё', icon: 'ellipsis' },
        ]}
        selected="dev"
      />
    </>
  ),
}

/** Markdown, diff and terminal rendering. */
export const Content: Story = {
  render: () => (
    <>
      <TopBar title="Контент" onBack={() => {}} />
      <Screen padded>
        <Prose
          markdown={`# Отчёт\n\nИсследование показало **три** варианта. Основной — \`relay\`.\n\n- Первый пункт\n- Второй пункт\n\n> Цитата из источника\n\n\`\`\`ts\nconst x = 1\n\`\`\``}
        />
        <DiffView
          lines={['@@ -1,3 +1,4 @@', ' import a', '-const x = 1', '+const x = 2', '+const y = 3']}
        />
        <Terminal lines={['$ bun test', '✓ 12 passed', '! 1 failed']} cursor height={120} />
        <SasCode value="482913" />
        <QrPlaceholder size={160} />
      </Screen>
    </>
  ),
}

/** A numbered list with a paragraph under each item, numbered from 1 and from 4 (#954). */
export const ListParagraphs: Story = {
  render: () => (
    <>
      <TopBar title="Списки" onBack={() => {}} />
      <Screen padded>
        <Prose
          markdown={`Риски:\n\n1. **OpenRouter — тоже получатель ПД.**\n\n   Цепочка: вы → OpenRouter (США) → провайдер модели → его субпроцессоры.\n\n2. **Динамический список ломает согласие.**\n\n   Если завтра OpenRouter добавил нового провайдера, старое согласие может не покрывать новую передачу.\n\n3. **Model ≠ provider.**\n\n   Пользователь выбирает модель, а OpenRouter может роутить запрос к разным провайдерам.\n\nЕщё:\n\n4. **DPA и zero-retention.**\n5. **Журнал передач.**`}
        />
      </Screen>
    </>
  ),
}

/** An answer with formulas (#1029): drawn in the text's colour, a wide one scrolling by itself. */
export const Formulas: Story = {
  render: () => (
    <>
      <TopBar title="Формулы" onBack={() => {}} />
      <Screen padded>
        <Prose markdown={FORMULA_ANSWER} />
      </Screen>
    </>
  ),
}

const FORMULA_PLACES = String.raw`Формула в пункте списка, в цитате и в таблице:

1. Сначала проверяются исходные данные за отчётный период.
2. Затем рассчитывается сумма арифметической прогрессии по формуле: \[ \sum_{k=1}^{n} k = \frac{n(n+1)}{2} \]
3. В конце результаты сверяются с предыдущим кварталом.
4. Число сочетаний \[ \binom{15}{3} = 455 \] для двенадцати шаров, и доля $\frac{1}{455}$ в строке.

- Маркированный пункт
  - вложенный, с ограничением $$x_1+x_2+x_3 \le 5$$ на первые три коробки
- и следующий пункт.

> По теореме Пифагора \[ a^2+b^2=c^2 \] для любого прямоугольного треугольника.

| Случай | Формула |
|---|---|
| без ограничений | $$\binom{15}{3}$$ |
| с ограничением | \(x_1 \le 5\) |

И отдельной строкой:

\[
(a+b)^{8}=a^{8}+8a^{7}b+28a^{6}b^{2}+56a^{5}b^{3}+70a^{4}b^{4}+56a^{3}b^{5}+28a^{2}b^{6}+8ab^{7}+b^{8}
\]

Конец ответа.`

/**
 * Formulas inside other text (#1038): in a list item (numbered, bulleted, nested), a quote, a
 * table's cell, a narrow column and a box that hugs its content. One set apart stands on lines
 * of its own in the item's indent, never as a picture in a line; each box is as tall as its formula.
 */
export const FormulaPlaces: Story = {
  render: () => (
    <>
      <TopBar title="Формулы в разных местах" onBack={() => {}} />
      <Screen padded>
        <Prose markdown={FORMULA_PLACES} />
        <View style={{ width: 180 }}>
          <Prose markdown={'Узкая колонка:\n\n$$\\sum_{i=1}^{4} x_i = 12$$\n\nи текст после.'} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Card>
            <Prose markdown={'По содержимому:\n\n$$\\binom{15}{3} = 455$$\n\nи текст после.'} />
          </Card>
        </View>
      </Screen>
    </>
  ),
}

/**
 * The person's own message is shown as typed (#1038): formulas are for answers. The same text
 * as an answer under it is drawn.
 */
export const FormulasTyped: Story = {
  render: () => {
    const typed =
      'Без инструментов. Первый абзац — блочная формула\n\n\\[ \\binom{15}{3} = 455 \\]\n\n; второй — блочная формула\n\n$$x_1+x_2+x_3 \\le 5$$\n\n; третий — \\(a^2+b^2=c^2\\) и $x$ в строке.'
    return (
      <>
        <TopBar title="Своё сообщение" onBack={() => {}} />
        <Screen padded>
          <UserTurn text={typed} when="только что" />
          <AssistantTurn markdown={typed} />
        </Screen>
      </>
    )
  },
}

/** The same answer while a formula is still being written: its source so far. */
export const FormulasWriting: Story = {
  render: () => (
    <>
      <TopBar title="Формулы" onBack={() => {}} />
      <Screen padded>
        <Prose markdown={FORMULA_ANSWER_OPEN} streaming />
      </Screen>
    </>
  ),
}

/** A table with links, emphasis, an escaped pipe and line breaks in its cells (#977). */
export const TableMarkup: Story = {
  render: () => (
    <>
      <TopBar title="Таблица" onBack={() => {}} />
      <Screen padded>
        <Prose
          markdown={`| **Дата** | Событие | [Источник](https://www.rbc.ru) |\n|:-|--|:-:|\n| 10.10.2022 | Начало *системной* кампании | [РБК, 12.10.2022](https://www.rbc.ru/politics/12/10/2022/6343d1439a794723c4b432bf) |\n| 11.10.2022 | ~~Отменено~~ ограничение \\| график | первая строка<br>вторая строка |\n\nТекст с _курсивом_, ~~зачёркнутым~~ и snake_case_name.`}
        />
      </Screen>
    </>
  ),
}

/** Empty and loading states. */
export const Empty: Story = {
  render: () => (
    <>
      <TopBar title="Пусто" />
      <Screen scroll={false}>
        <EmptyState
          icon="smartphone"
          title="Подключите установку"
          text="Отсканируйте QR-код в кабинете или Buff Code."
          action={{ label: 'Сканировать', icon: 'qrCode' }}
        />
        <Text align="center" tone="muted" variant="caption">
          — или —
        </Text>
        <EmptyState title="Загрузка" loading />
      </Screen>
    </>
  ),
}
