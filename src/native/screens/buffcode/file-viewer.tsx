/** @jsxRuntime automatic */
import { useContext, useMemo, type ReactNode } from 'react'
import { Image, Pressable, ScrollView, View } from 'react-native'
import { Button, IconButton } from '../../Button.tsx'
import { DownloadProgress, ProgressBar } from '../../Download.tsx'
import { downloadLabel, downloadShare, sizeLabel, type Download } from '../../download.ts'
import { EmptyState, Spinner } from '../../Feedback.tsx'
import { Icon } from '../../Icon.tsx'
import { AnchoredScroll } from '../../prose-anchors.tsx'
import { Prose } from '../../Prose.tsx'
import { besideFiles, ProseFilesContext } from '../../SelectableFlow.tsx'
import { Text } from '../../Text.tsx'
import { useLocale, useT, useTheme } from '../../theme.tsx'
import { pathName } from '../../../shared/paths.ts'
import { useFileMenu, type FileAction } from './file-menu.tsx'
import { isMarkdown, PageOrSource, Source } from './file-source.tsx'

/** What a document is, for its card: PDF, Word, Excel, PowerPoint or just a file. */
function documentKind(mime: string): string {
  if (mime.includes('pdf')) return 'PDF'
  if (/wordprocessing|msword|opendocument\.text|rtf/.test(mime)) return 'Word'
  if (/spreadsheet|ms-excel/.test(mime)) return 'Excel'
  if (/presentation|ms-powerpoint/.test(mime)) return 'PowerPoint'
  return ''
}

/**
 * A file, read-only: its source, a picture, a page shown rendered or as code (#808), the host's
 * preview of a document (#710), or a document card that hands it to another app; while it comes,
 * how much came and how long is left (#809). «Save» puts the file on the phone (#1282); share, copy
 * the text and, in a session, «add to chat» are in the menu beside it.
 */
export function FileViewer({
  path,
  content,
  image,
  page,
  preview,
  binary,
  loading = false,
  progress,
  language,
  notFound = false,
  disabled = false,
  partial = false,
  fetching,
  backLabel,
  onBack,
  onSave,
  onShare,
  onPreview,
  onCopy,
  onAddToChat,
}: {
  path: string
  content: string
  /** A picture file (#27): its data: URI — shown as the picture, not as «(image/png)». */
  image?: string
  /** A page (#808): the host's rendering of it; «Code» shows `content`. */
  page?: ReactNode
  /** The host's viewer of the whole file — a document or a zoomable picture (#710). */
  preview?: ReactNode
  /** A file the app does not draw and the host gave no preview of: its type and size. */
  binary?: { mime: string; bytes: number }
  /** The file is still on its way. */
  loading?: boolean
  /** How much of it came (#809); without it — a spinner. */
  progress?: Download
  language?: string
  notFound?: boolean
  /** No connection to the file's computer. */
  disabled?: boolean
  /** Only the file's first part is here (#1282): the rest comes when it is handed on. */
  partial?: boolean
  /** The rest is on its way, to be saved, shared or copied (#1282). */
  fetching?: Download
  /** What «back» leads to; in a session — all files. */
  backLabel?: string
  onBack?: () => void
  /** The file goes to a place on the phone the person picks (#1282). */
  onSave?: () => void
  onShare?: () => void
  /** The system's viewer of the whole file — Quick Look on iOS (#710). */
  onPreview?: () => void
  /** The whole text of a text file goes to the clipboard (#936); the host does it. */
  onCopy?: () => void
  /** In a session: the file goes into the message being written. */
  onAddToChat?: () => void
}) {
  const t = useT()
  const locale = useLocale()
  const theme = useTheme()
  const c = theme.colors
  const name = pathName(path)
  const chatFiles = useContext(ProseFilesContext)
  const documentFiles = useMemo(
    () => (chatFiles ? besideFiles(chatFiles, path) : null),
    [chatFiles, path],
  )
  // What shows as text — a source, a page, a Markdown document — has a text to copy.
  const text = !notFound && !loading && !preview && !binary && !image
  const here = !notFound && !loading
  // The rest of the file is on the computer, and the computer is out of reach.
  const cut = here && partial && disabled
  const actions: FileAction[] = here
    ? [
        ...(onShare
          ? [{ icon: 'share' as const, title: t('buffcode.shareFile'), off: cut, onPress: onShare }]
          : []),
        ...(onCopy && text
          ? [{ icon: 'copy' as const, title: t('buffcode.copyFile'), off: cut, onPress: onCopy }]
          : []),
        ...(onAddToChat
          ? [
              {
                icon: 'messageSquare' as const,
                title: t('buffcode.addFileToChat'),
                off: disabled,
                onPress: onAddToChat,
              },
            ]
          : []),
      ]
    : []
  const menu = useFileMenu(actions, !!fetching)
  const body = (): ReactNode => {
    if (notFound) return <EmptyState icon="fileText" title={t('common.error')} text={path} />
    if (loading)
      return progress ? (
        <DownloadProgress name={name} {...progress} />
      ) : (
        <View
          accessibilityLabel={t('common.loading')}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Spinner size="large" />
        </View>
      )
    if (page)
      return (
        <PageOrSource
          page={page}
          content={content}
          language={language}
          sourceLabel={t('buffcode.viewCode')}
        />
      )
    if (preview) return <View style={{ flex: 1 }}>{preview}</View>
    if (binary)
      return (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: theme.space(3),
            padding: theme.space(6),
          }}
        >
          <Icon name="file" size={40} color={c.mutedForeground} />
          <Text align="center" style={{ fontWeight: '500' }}>
            {name}
          </Text>
          <Text variant="caption" tone="muted">
            {[documentKind(binary.mime), sizeLabel(binary.bytes, locale)]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {onPreview && (
            <Button variant="primary" leadingIcon="eye" onPress={onPreview}>
              {t('buffcode.preview')}
            </Button>
          )}
          <Button
            variant={onPreview ? 'secondary' : 'primary'}
            leadingIcon="externalLink"
            onPress={onShare}
            disabled={cut || !!fetching}
          >
            {t('buffcode.openIn')}
          </Button>
        </View>
      )
    if (image)
      return (
        <ScrollView contentContainerStyle={{ padding: theme.space(3), alignItems: 'center' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('buffcode.preview')}
            disabled={!onPreview}
            onPress={onPreview}
            style={{ width: '100%' }}
          >
            <Image
              source={{ uri: image }}
              accessibilityLabel={path}
              accessibilityIgnoresInvertColors
              resizeMode="contain"
              style={{ width: '100%', aspectRatio: 1, borderRadius: theme.radius.md }}
            />
          </Pressable>
        </ScrollView>
      )
    // Markdown (#936) reads as a document; its source is one tap away, as a page's is.
    if (isMarkdown(path, language))
      return (
        <PageOrSource
          page={
            <AnchoredScroll contentContainerStyle={{ padding: theme.space(4) }}>
              {/* #1047, #1048: its pictures and links are read from its own folder. */}
              <ProseFilesContext.Provider value={documentFiles}>
                <Prose markdown={content} />
              </ProseFilesContext.Provider>
            </AnchoredScroll>
          }
          content={content}
          language="markdown"
          sourceLabel={t('buffcode.viewText')}
        />
      )
    return <Source content={content} language={language} />
  }
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space(1),
          paddingHorizontal: theme.space(2),
          height: 48,
          borderBottomWidth: 1,
          borderBottomColor: c.border,
        }}
      >
        <IconButton
          icon="arrowLeft"
          label={backLabel ?? t('buffcode.allFiles')}
          onPress={onBack}
          size="sm"
        />
        <Text
          variant="mono"
          numberOfLines={1}
          ellipsizeMode="middle"
          accessibilityLabel={path}
          style={{ flex: 1 }}
        >
          {name}
        </Text>
        {onSave && here && (
          <Button
            // A document's card has the screen's primary button already.
            variant={binary ? 'outline' : 'primary'}
            size="sm"
            leadingIcon="download"
            onPress={onSave}
            loading={!!fetching}
            disabled={cut}
          >
            {t('common.save')}
          </Button>
        )}
        {menu.button}
      </View>
      {fetching && (
        <View
          accessibilityLiveRegion="polite"
          style={{ paddingHorizontal: theme.space(4), paddingVertical: theme.space(2), gap: 6 }}
        >
          <ProgressBar value={downloadShare(fetching)} />
          <Text variant="caption" tone="muted">
            {downloadLabel(fetching, t, locale)}
          </Text>
        </View>
      )}
      {cut && (
        <Text
          variant="caption"
          tone="muted"
          style={{ paddingHorizontal: theme.space(4), paddingVertical: theme.space(2) }}
        >
          {t('buffcode.filePartial')}
        </Text>
      )}
      {body()}
      {menu.menu}
    </View>
  )
}
