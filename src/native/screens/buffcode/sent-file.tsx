/** @jsxRuntime automatic */
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Image, Pressable, View } from 'react-native'
import {
  PICTURE_RATIO,
  PICTURE_TILE,
  isSmallPicture,
  tileBox,
  tileRatio,
} from '../../../shared/chat/pictures.ts'
import type { PictureFile } from '../../../shared/chat-model.ts'
import { MarkNumber } from './composer-parts.tsx'
import { useNear } from '../../near-screen.tsx'
import { useWide } from '../../wide.ts'
import { Icon } from '../../Icon.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import { sizeLabel } from '../../download.ts'

/**
 * A file the agent handed over (#708): its kind, name, size and the agent's note; a tap opens it —
 * a picture or text in the app, a document in the system's viewer. A picture with a small view is
 * not a card but a tile (`SentPictures`, #1033).
 */
export function SentFile({
  name,
  mime,
  bytes,
  note,
  onOpen,
}: {
  name: string
  mime: string
  bytes: number
  note?: string
  onOpen?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  const c = theme.colors
  const icon = mime.startsWith('image/') ? 'image' : mime.startsWith('text/') ? 'fileText' : 'file'
  const card = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('buffcode.sentFile')}: ${name}`}
      disabled={!onOpen}
      onPress={onOpen}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space(3),
        padding: theme.space(3),
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.card,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: theme.radius.sm,
          backgroundColor: c.brandSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={18} color={c.brandSoftForeground} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="caption" tone="muted">
          {t('buffcode.sentFile')} · {sizeLabel(bytes, locale)}
        </Text>
        <Text numberOfLines={2} style={{ fontWeight: '500' }}>
          {name}
        </Text>
        {note ? (
          <Text variant="caption" tone="muted" numberOfLines={3}>
            {note}
          </Text>
        ) : null}
      </View>
      <Icon name="chevronRight" size={16} color={c.mutedForeground} />
    </Pressable>
  )
  return card
}

/**
 * Pictures the agent handed over (#1033), as small previews of themselves: tiles of one height
 * that keep each picture's proportions, wrapping onto the next row. A tap opens the picture in
 * the file's viewer — its name, zoom and «Share» are there. A tile whose picture has not come
 * yet holds its place; `onNear` says it is about to be seen (#1295).
 */
export function SentPictures({
  files,
  onOpen,
  onNear,
}: {
  files: PictureFile[]
  onNear?: (id: string) => void
  onOpen?: (file: PictureFile) => void
}) {
  const theme = useTheme()
  const { wide } = useWide()
  const height = wide ? PICTURE_TILE.height : PICTURE_TILE.compact
  return (
    <View
      accessibilityRole="list"
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.space(2) }}
    >
      {files.map((file) => (
        <PictureTile
          key={file.id}
          file={file}
          height={height}
          {...(onOpen ? { onOpen: () => onOpen(file) } : {})}
          {...(onNear ? { onNear } : {})}
        />
      ))}
    </View>
  )
}

function PictureTile({
  file,
  height,
  onOpen,
  onNear,
}: {
  file: PictureFile
  height: number
  onNear?: (id: string) => void
  onOpen?: () => void
}) {
  const t = useT()
  const theme = useTheme()
  const c = theme.colors
  // The picture's own proportions, once it is here, win over the ones it was announced with.
  const [seen, setSeen] = useState<{ uri: string; ratio: number; small: boolean } | null>(null)
  const uri = file.preview
  const tile = useRef<ComponentRef<typeof View>>(null)
  const near = useNear(tile)
  const tell = useRef(onNear)
  tell.current = onNear
  useEffect(() => {
    if (near) tell.current?.(file.id)
  }, [near, file.id])
  useEffect(() => {
    if (!uri) return
    let live = true
    Image.getSize(
      uri,
      (w, h) =>
        live &&
        w > 0 &&
        h > 0 &&
        setSeen({ uri, ratio: tileRatio(w, h), small: isSmallPicture(w, h) }),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [uri])
  const ratio = (seen && seen.uri === uri ? seen.ratio : file.ratio) ?? PICTURE_RATIO.unknown
  const box = tileBox(ratio, height)
  return (
    <Pressable
      ref={tile}
      accessibilityRole="button"
      accessibilityLabel={`${t('buffcode.openPicture')}: ${file.name}`}
      aria-busy={!uri}
      disabled={!onOpen}
      onPress={onOpen}
      style={({ pressed }) => ({
        width: box.width,
        height: box.height,
        maxWidth: '100%',
        borderRadius: theme.radius.md,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.muted,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityIgnoresInvertColors
          // An icon keeps its own size in the middle of the tile: stretched, it would be a blur.
          resizeMode={seen && seen.uri === uri && seen.small ? 'center' : 'cover'}
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Icon name="image" size={20} color={c.mutedForeground} />
      )}
      {file.mark !== undefined && (
        <View style={{ position: 'absolute', top: 6, left: 6 }}>
          <MarkNumber n={file.mark} size={20} />
        </View>
      )}
    </Pressable>
  )
}
