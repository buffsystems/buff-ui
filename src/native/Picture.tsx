/** @jsxRuntime automatic */
// A picture of a Markdown text on the phone (#1047): a file of the machine as the screen read it
// (`ProseFiles.picture`), an SVG through the host's SVG component, a web picture by its https
// address. One the screen cannot show is its name — never a broken image.
import { useContext, useState } from 'react'
import { Image, View } from 'react-native'
import { ProseFilesContext } from './SelectableFlow.tsx'
import { Text } from './Text.tsx'
import { useHost, useTheme } from './theme.tsx'

/** What the screen read for a picture's source: an address to load, or an SVG's text. */
export type ProsePicture = { uri: string } | { svg: string }

/** An SVG's proportions from its width/height or viewBox; a square when it names none. */
export function svgRatio(xml: string): number {
  const head = /<svg\b[^>]*>/i.exec(xml)?.[0] ?? ''
  const num = (name: string): number =>
    Number.parseFloat(new RegExp(`\\b${name}="([\\d.]+)`).exec(head)?.[1] ?? '')
  const [w, h] = [num('width'), num('height')]
  if (w > 0 && h > 0) return w / h
  const box = /\bviewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/.exec(head)
  return box && Number(box[2]) > 0 ? Number(box[1]) / Number(box[2]) : 1
}

/** An SVG's own width in its units; 0 — it names none. */
const svgWidth = (xml: string): number =>
  Number.parseFloat(/<svg\b[^>]*\bwidth="([\d.]+)/i.exec(xml)?.[1] ?? '') || 0

export function Picture({ src, alt }: { src: string; alt: string }) {
  const theme = useTheme()
  const { svg: Svg } = useHost()
  const files = useContext(ProseFilesContext)
  const [width, setWidth] = useState(0)
  const [ratio, setRatio] = useState(16 / 9)
  // Its own width at most: a small picture is not blown up to the line's.
  const [own, setOwn] = useState<number | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const read: ProsePicture | null | undefined = /^https:\/\//i.test(src)
    ? { uri: src }
    : files?.picture?.(src)
  const name = (
    <Text tone="fg2" selectable>
      {alt || src}
    </Text>
  )
  if (read === undefined) return <View accessibilityLabel={alt || src} style={{ minHeight: 24 }} />
  if (read === null || failed) return name
  if ('svg' in read) {
    if (!Svg) return name
    const r = svgRatio(read.svg)
    const svgOwn = svgWidth(read.svg)
    const shown = width > 0 ? Math.min(width, svgOwn || width) : svgOwn || 320
    return (
      <View
        accessibilityRole="image"
        accessibilityLabel={alt || src}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        {/* Its own width until the line's is known — never wider than the line once it is. */}
        <Svg xml={read.svg} width={shown} height={shown / r} color={theme.colors.foreground} />
      </View>
    )
  }
  // Its size set outright: a ratio with a capped width leaves the box as tall as the uncapped one.
  const shownWidth = width > 0 ? Math.min(width, own ?? width) : own
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Image
        source={{ uri: read.uri }}
        accessibilityLabel={alt || src}
        resizeMode="contain"
        onLoad={(e) => {
          const { width: w, height: h } = e.nativeEvent.source ?? { width: 0, height: 0 }
          if (w > 0 && h > 0) {
            setRatio(w / h)
            setOwn(w)
          }
        }}
        onError={() => setFailed(true)}
        style={{
          ...(shownWidth
            ? { width: shownWidth, height: shownWidth / ratio }
            : { width: '100%', aspectRatio: ratio }),
          borderRadius: theme.radius.sm,
        }}
      />
    </View>
  )
}
