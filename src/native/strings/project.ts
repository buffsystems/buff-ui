import { defineStrings } from '../i18n.ts'

/** A project's details and instructions (#1008): the words of Claude-like project sheets. */
export const S = defineStrings({
  'project.details': { ru: 'Изменить сведения', en: 'Edit details' },
  'project.detailsMenu': { ru: 'Изменить сведения…', en: 'Edit details…' },
  'project.what': { ru: 'Над чем вы работаете?', en: 'What are you working on?' },
  'project.goal': { ru: 'Чего вы хотите достичь?', en: 'What are you trying to achieve?' },
  'project.goalPlaceholder': {
    ru: 'Опишите проект, его цели, тему…',
    en: 'Describe the project, its goals, its subject…',
  },
  'project.goalHint': {
    ru: 'Это пояснение для вас — агент его не получает.',
    en: 'This description is for you — the agent does not get it.',
  },
  'project.instructions': { ru: 'Инструкции', en: 'Instructions' },
  'project.instructionsMenu': { ru: 'Инструкции…', en: 'Instructions…' },
  'project.instructionsAdd': { ru: 'Добавить инструкции', en: 'Add instructions' },
  'project.instructionsHint': {
    ru: 'Агент получает их в каждом чате проекта.',
    en: 'The agent gets them in every chat of the project.',
  },
  'project.instructionsNew': {
    ru: 'Укажите, как вести себя и отвечать в этом проекте',
    en: 'Say how to behave and answer in this project',
  },
  'project.instructionsOf': {
    ru: 'Укажите, как вести себя и отвечать в проекте «{name}»',
    en: 'Say how to behave and answer in the project “{name}”',
  },
  'project.about': { ru: 'Сведения о проекте', en: 'About the project' },
  'project.aboutAdd': { ru: 'Добавить пояснение', en: 'Add a description' },
  'project.colour': { ru: 'Цвет', en: 'Colour' },
  'project.colourOrange': { ru: 'Оранжевый', en: 'Orange' },
  'project.colourYellow': { ru: 'Жёлтый', en: 'Yellow' },
  'project.colourCyan': { ru: 'Бирюзовый', en: 'Cyan' },
  'project.colourGreen': { ru: 'Зелёный', en: 'Green' },
  'project.colourRed': { ru: 'Красный', en: 'Red' },
  'project.colourPink': { ru: 'Розовый', en: 'Pink' },
  'project.colourBlue': { ru: 'Синий', en: 'Blue' },
  'project.colourPurple': { ru: 'Фиолетовый', en: 'Purple' },
  'project.colourGray': { ru: 'Серый', en: 'Grey' },
  'project.machineStarting': { ru: 'Машина запускается…', en: 'The machine is starting…' },
})
