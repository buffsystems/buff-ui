/*
  `@buff/ui/chat-model` (#969): what a client's logic needs from the design system without a
  face — the shapes the chat, the machine and the account screens are drawn from, and the pure
  helpers both faces share. Nothing here imports React, React Native or the DOM.
*/
export type * from './chat-model.ts'
export type * from './install-model.ts'
export type * from './cloud-model.ts'
export type { Translate } from './translate.ts'
export type { LanguageChoice, Locale } from './locale.ts'
export * from './share-model.ts'
export { downloadLabel, downloadShare, sizeLabel, type Download } from './download.ts'
export {
  columnWidths,
  parseAddresses,
  parseInline,
  parseMarkdown,
  type Block as MarkdownBlock,
  type Inline,
} from './markdown.ts'
export { highlight, highlightLine, type Token, type TokenKind } from './highlight.ts'
export { sizeText, usageLine, usagePercent } from './usage.ts'
export { byteParts, usedPercent } from './bytes.ts'
export { follow, FOLLOWING, NEAR_END, type Follow, type FollowEvent, type Move } from './follow.ts'
export * from './import-model.ts'
export * from './harness-import-model.ts'
export { groupPictures } from './picture-rows.ts'
export {
  PICTURE_OLD_MAX,
  PICTURE_RATIO,
  PICTURE_TILE,
  PICTURE_WAIT_MS,
  PICTURE_WHOLE_MAX,
  isPicture,
  isSmallPicture,
  pictureUri,
  readWholeInstead,
  tileBox,
  tileRatio,
} from './chat/pictures.ts'
export type { ImproveChatRecord, ImproveSentRecord } from './improve-records.ts'
