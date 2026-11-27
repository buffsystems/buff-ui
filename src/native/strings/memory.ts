import { defineStrings } from '../i18n.ts'

/** The agent's memory (#972): instructions and notes of the account and of a project. */
export const S = defineStrings({
  'memory.title': { ru: 'Память', en: 'Memory' },
  'memory.lead': {
    ru: 'Что агент знает о вас и ваших проектах из чата в чат: ваши инструкции и то, что он запомнил сам.',
    en: 'What the agent knows about you and your projects from chat to chat: your instructions and what it noted itself.',
  },
  'memory.all': { ru: 'Память включена', en: 'Memory is on' },
  'memory.allHint': {
    ru: 'Инструкции и заметки попадают в каждый новый чат.',
    en: 'The instructions and the notes reach every new chat.',
  },
  'memory.offLead': {
    ru: 'Память выключена: чаты идут без инструкций и заметок. Сами заметки сохранены.',
    en: 'Memory is off: chats go without the instructions and the notes. The notes themselves are kept.',
  },
  'memory.scopeOn': { ru: 'Давать заметки чатам', en: 'Give the notes to chats' },
  'memory.accountNotes': { ru: 'Память аккаунта', en: 'The account’s memory' },
  'memory.accountNotesHint': {
    ru: 'Для всех ваших чатов на этой машине.',
    en: 'For all your chats on this machine.',
  },
  'memory.project': { ru: 'Проект', en: 'Project' },
  'memory.projectNotes': { ru: 'Память проекта', en: 'The project’s memory' },
  'memory.projectNotesOf': { ru: 'Память проекта «{name}»', en: 'The memory of «{name}»' },
  'memory.projectNotesHint': {
    ru: 'Только для чатов этого проекта.',
    en: 'Only for this project’s chats.',
  },
  'memory.useAccount': { ru: 'Использовать память аккаунта', en: 'Use the account’s memory' },
  'memory.useAccountHint': {
    ru: 'Заметки аккаунта тоже попадают в чаты этого проекта.',
    en: 'The account’s notes reach this project’s chats too.',
  },
  'memory.instructions': { ru: 'Инструкции', en: 'Instructions' },
  'memory.instructionsField': { ru: 'Текст инструкций', en: 'The instructions’ text' },
  'memory.instructionsEmpty': {
    ru: 'Не заданы. Например: как к вам обращаться, как оформлять ответы.',
    en: 'None yet. For example: how to address you, how to lay out the answers.',
  },
  'memory.instructionsPlaceholder': {
    ru: 'Что агент должен учитывать в каждом чате',
    en: 'What the agent should keep in mind in every chat',
  },
  'memory.note': { ru: 'Заметка', en: 'Note' },
  'memory.notePlaceholder': { ru: 'Что запомнить', en: 'What to remember' },
  'memory.addNote': { ru: 'Добавить заметку', en: 'Add a note' },
  'memory.editNote': { ru: 'Изменить заметку', en: 'Change the note' },
  'memory.removeNote': { ru: 'Удалить заметку', en: 'Delete the note' },
  'memory.removeTitle': { ru: 'Удалить заметку?', en: 'Delete the note?' },
  'memory.over': {
    ru: 'Заметок больше, чем помещается в чат: самые старые в него не попадают.',
    en: 'There are more notes than a chat takes: the oldest do not reach it.',
  },
  'memory.failed': { ru: 'Память недоступна', en: 'Memory is unavailable' },
  'memory.failedText': {
    ru: 'Не удалось прочитать память на этой машине. Если на компьютере старый Buff Code, обновите его.',
    en: 'The memory of this machine could not be read. If the computer runs an old Buff Code, update it.',
  },
  'memory.saved': { ru: 'Сохранено в память', en: 'Saved to memory' },
  'memory.removed': { ru: 'Убрано из памяти', en: 'Removed from memory' },
  'memory.edited': {
    ru: 'Сохранено в память, потом изменено',
    en: 'Saved to memory, changed since',
  },
  'memory.undo': { ru: 'Отменить', en: 'Undo' },
  'memory.undoFailed': {
    ru: 'Не удалось убрать заметку из памяти. Попробуйте ещё раз.',
    en: 'The note could not be removed from memory. Try again.',
  },
})
