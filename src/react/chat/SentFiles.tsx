/** @jsxRuntime automatic */
// What the agent handed over (#969, CH-03): a picture is shown in the transcript itself, any
// other file is a card. The bytes come from the machine when the card is first on screen.
import { useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { FileCard, ImageCard } from '../ChatCards.tsx'
import { IconButton } from '../IconButton.tsx'
import { Tooltip } from '../Tooltip.tsx'
import { toast } from '../toast.ts'
import { useChatHost } from './host.tsx'
import { downloadBlob } from './host.tsx'
import type { FileLinks } from '../../shared/chat/index.ts'
import type { SentFile } from '../../shared/chat/index.ts'
import { sizeWords } from '../../shared/chat/index.ts'

const KIND = (mime: string, name: string): string =>
  (name.includes('.') ? name.split('.').at(-1)! : (mime.split('/').at(-1) ?? '')).toUpperCase()

function useBlob(
  read: ((path: string) => Promise<Blob>) | undefined,
  file: SentFile,
  wanted: boolean,
) {
  const [state, setState] = useState<{ url?: string; blob?: Blob; failed?: true }>({})
  const asked = useRef(false)
  useEffect(() => {
    if (!read || !wanted || asked.current) return
    asked.current = true
    let url: string | undefined
    read(file.path).then(
      (blob) => {
        url = URL.createObjectURL(blob)
        setState({ url, blob })
      },
      () => {
        asked.current = false
        setState({ failed: true })
      },
    )
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
    // The file of a card never changes; the way to read it only appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read !== undefined, wanted, file.path])
  return state
}

function Sent({ file, links }: { file: SentFile; links: FileLinks | null }) {
  const { t, locale, readFile, saveFile = downloadBlob } = useChatHost()
  const image = file.mime.startsWith('image/')
  const [busy, setBusy] = useState(false)
  const got = useBlob(readFile, file, image)
  const meta = [KIND(file.mime, file.name), file.bytes ? sizeWords(file.bytes, t, locale) : null]
    .filter(Boolean)
    .join(' · ')
  const save = async () => {
    if (!readFile || busy) return
    setBusy(true)
    try {
      saveFile(got.blob ?? (await readFile(file.path)), file.name)
    } catch {
      toast(t('card.fileFailed'), 'error')
    } finally {
      setBusy(false)
    }
  }
  // A card opens the file beside the chat. Never as a page of its own: a picture's address
  // opened in a tab would run whatever an SVG carries, with this site's rights.
  const href = links?.href(file.path) ?? undefined
  const show = href ? () => links?.open(file.path) : undefined
  const download = (
    <Tooltip content={t('card.download')}>
      <IconButton
        icon={Download}
        aria-label={`${t('card.download')}: ${file.name}`}
        size="sm"
        disabled={!readFile || busy}
        onClick={() => void save()}
      />
    </Tooltip>
  )
  if (image)
    return (
      <ImageCard
        src={got.url}
        alt={file.note ?? `${t('card.image')}: ${file.name}`}
        name={file.name}
        meta={meta}
        loading={!got.url && !got.failed}
        problem={got.failed ? t('card.imageFailed') : undefined}
        openLabel={t('card.openImage')}
        href={href}
        onOpen={show}
        actions={download}
      />
    )
  return (
    <FileCard
      name={file.name}
      meta={meta}
      note={file.note}
      href={href}
      onOpen={show ?? (() => void save())}
      actions={download}
    />
  )
}

export function SentFiles({ files, links }: { files: SentFile[]; links: FileLinks | null }) {
  return (
    <>
      {files.map((file) => (
        <Sent key={file.id} file={file} links={links} />
      ))}
    </>
  )
}
