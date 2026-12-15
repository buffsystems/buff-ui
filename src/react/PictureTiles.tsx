/** @jsxRuntime automatic */
import { useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { cx } from './cx.ts'
import { PICTURE_RATIO, isSmallPicture, tileRatio } from '../shared/chat/pictures.ts'

export interface PictureTile {
  id: string
  /** The file's name: under the pointer and read out with the press. */
  name: string
  /** What the picture shows, if anyone said. */
  alt?: string
  /** The picture's small view (an object or data address); absent while it is on its way. */
  src?: string
  /** Width to height, when known before the picture came: the placeholder takes its place exactly. */
  ratio?: number
  /** Makes the tile a real link: a modified press opens the same picture the app's way. */
  href?: string
  onOpen?: () => void
  /** Sits over the tile's lower edge beside the name while the pointer is on it (download). */
  actions?: ReactNode
  /** The number of its mark in the message's text (#1146): «1» for «[Картинка 1]». */
  mark?: number
}

/**
 * Pictures of a chat as small previews of themselves (#1033): tiles of one height that keep each
 * picture's proportions, wrapping onto the next row; a press opens the whole picture. A tile
 * whose picture has not come yet holds its place, so nothing moves when it does. The name and
 * the actions show over the lower edge under a pointer or the keyboard's focus; under a finger
 * the tile is only the picture — its name and actions are where it opens.
 */
export function PictureTiles({
  label,
  openLabel,
  items,
  align = 'start',
  onRatio,
  onBroken,
  listRef,
}: {
  /** The list's element, for whoever watches it come on screen. */
  listRef?: (node: HTMLUListElement | null) => void
  /** Names the list: «Картинки». */
  label: string
  /** Names the press: «Открыть картинку». */
  openLabel: string
  items: PictureTile[]
  /** `end` — under the person's own message, by its edge. */
  align?: 'start' | 'end'
  /** A picture loaded: its real proportions, for whoever remembers them. */
  onRatio?: (id: string, ratio: number) => void
  /** The address gave no picture (bytes the browser does not draw): the caller shows a card. */
  onBroken?: (id: string) => void
}) {
  if (items.length === 0) return null
  return (
    <ul
      ref={listRef}
      className={cx('ui-pictures', align === 'end' && 'ui-pictures--end')}
      aria-label={label}
    >
      {items.map((item) => (
        <Tile
          key={item.id}
          item={item}
          openLabel={openLabel}
          onRatio={onRatio}
          onBroken={onBroken}
        />
      ))}
    </ul>
  )
}

function Tile({
  item,
  openLabel,
  onRatio,
  onBroken,
}: {
  item: PictureTile
  openLabel: string
  onRatio?: (id: string, ratio: number) => void
  onBroken?: (id: string) => void
}) {
  const [seen, setSeen] = useState<{ src: string; ratio: number; small: boolean } | null>(null)
  // The proportions the picture itself has win over the ones it was announced with.
  const ratio = (seen && seen.src === item.src ? seen.ratio : item.ratio) ?? PICTURE_RATIO.unknown
  const face = item.src ? (
    <img
      className={cx(
        'ui-picture__img',
        seen && seen.src === item.src && seen.small && 'ui-picture__img--small',
      )}
      src={item.src}
      alt={item.alt ?? item.name}
      draggable={false}
      onError={() => onBroken?.(item.id)}
      onLoad={(e) => {
        const img = e.currentTarget
        const real = tileRatio(img.naturalWidth, img.naturalHeight)
        if (!img.naturalWidth || !img.naturalHeight) return
        setSeen({
          src: item.src!,
          ratio: real,
          small: isSmallPicture(img.naturalWidth, img.naturalHeight),
        })
        onRatio?.(item.id, real)
      }}
    />
  ) : (
    <span className="ui-picture__blank ui-skeleton" aria-busy />
  )
  const press = (e: MouseEvent) => {
    if (!item.onOpen || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    item.onOpen()
  }
  const name = `${openLabel}: ${item.name}`
  return (
    <li className="ui-picture" style={{ '--ui-picture-ratio': String(ratio) } as CSSProperties}>
      {item.href ? (
        <a className="ui-picture__open" href={item.href} aria-label={name} onClick={press}>
          {face}
        </a>
      ) : (
        <button
          type="button"
          className="ui-picture__open"
          aria-label={name}
          disabled={!item.onOpen}
          onClick={item.onOpen}
        >
          {face}
        </button>
      )}
      {item.mark !== undefined && (
        <span className="ui-picture__n" aria-hidden>
          {item.mark}
        </span>
      )}
      <span className="ui-picture__bar">
        <span className="ui-picture__name" title={item.name}>
          {item.name}
        </span>
        {item.actions && <span className="ui-picture__actions">{item.actions}</span>}
      </span>
    </li>
  )
}
