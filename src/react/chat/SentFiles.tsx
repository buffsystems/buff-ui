/** @jsxRuntime automatic */
// What the agent handed over (#969, #1033): pictures are shown in the transcript as small
// previews of themselves, any other file is a card. A preview is asked from the host when its
// tile is first on screen and again whenever the chat's files may have changed.
import { useEffect, useRef, useState } from 'react'
import { Download, FileImage } from 'lucide-react'
import { FileCard } from '../ChatCards.tsx'
import { Dialog, DialogBody, DialogFooter } from '../Dialog.tsx'
import { Button } from '../Button.tsx'
import { IconButton } from '../IconButton.tsx'
import { PictureTiles } from '../PictureTiles.tsx'
import { Tooltip } from '../Tooltip.tsx'
import { toast } from '../toast.ts'
import { useChatHost } from './host.tsx'
import { downloadBlob } from './host.tsx'
import type { FileLinks } from '../../shared/chat/index.ts'
import type { SentFile } from '../../shared/chat/index.ts'
import {
  PICTURE_WAIT_MS,
  isPicture,
  sizeWords,
  splitSent,
  tileRatio,
} from '../../shared/chat/index.ts'

const KIND = (mime: string, name: string): string =>
  (name.includes('.') ? name.split('.').at(-1)! : (mime.split('/').at(-1) ?? '')).toUpperCase()

/** The proportions pictures turned out to have: a tile coming back on screen takes its place at once. */
const ratios = new Map<string, number>()

/** Whether the element has been on screen (or near it) yet; without an observer — at once. */
function useSeen(): [(node: Element | null) => void, boolean] {
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined')
  const watch = useRef<IntersectionObserver | null>(null)
  const ref = (node: Element | null) => {
    watch.current?.disconnect()
    watch.current = null
    if (!node || seen) return
    watch.current = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setSeen(true),
      { rootMargin: '400px' },
    )
    watch.current.observe(node)
  }
  return [ref, seen]
}

/**
 * A picture's small view: the host's preview, else the file itself. Asked when `wanted`, and
 * again on every change of the host's stamp; what is shown stays until the new one has come.
 */
function usePicture(file: SentFile, wanted: boolean): { src?: string; failed?: true } {
  const { readThumb, knownThumb, readFile, picturesStamp } = useChatHost()
  const [state, setState] = useState<{ src?: string; failed?: true }>(() => {
    const known = knownThumb?.(file.path)
    return known ? { src: known.uri } : {}
  })
  // An address made here for a file read whole: released when replaced and when the tile goes.
  const made = useRef<string | undefined>(undefined)
  const able = readThumb !== undefined || readFile !== undefined
  useEffect(() => {
    if (!wanted || !able) return
    let live = true
    // The wait is bounded (#1038): a preview that does not come gives its place to the card.
    const late = setTimeout(
      () => live && setState((had) => (had.src ? had : { failed: true })),
      PICTURE_WAIT_MS,
    )
    const asked = readThumb
      ? readThumb({ path: file.path, bytes: file.bytes }).then((thumb) => ({ uri: thumb.uri }))
      : readFile!(file.path).then((blob) => ({ uri: URL.createObjectURL(blob), own: true }))
    asked.then(
      (got: { uri: string; own?: boolean }) => {
        clearTimeout(late)
        if (!live) {
          if (got.own) URL.revokeObjectURL(got.uri)
          return
        }
        const old = made.current
        made.current = got.own ? got.uri : undefined
        setState({ src: got.uri })
        if (old) URL.revokeObjectURL(old)
      },
      // A picture already shown stays: only one that never came is a card.
      () => {
        clearTimeout(late)
        if (live) setState((had) => (had.src ? had : { failed: true }))
      },
    )
    return () => {
      live = false
      clearTimeout(late)
    }
    // The host's ways only appear; the path and the stamp say when to ask again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [able, wanted, file.path, picturesStamp])
  useEffect(
    () => () => {
      if (made.current) URL.revokeObjectURL(made.current)
    },
    [],
  )
  return state
}

function useSave(file: SentFile): { save: () => void; busy: boolean; able: boolean } {
  const { t, readFile, saveFile = downloadBlob } = useChatHost()
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (!readFile || busy) return
    setBusy(true)
    try {
      saveFile(await readFile(file.path), file.name)
    } catch {
      toast(t('card.fileFailed'), 'error')
    } finally {
      setBusy(false)
    }
  }
  return { save: () => void save(), busy, able: readFile !== undefined }
}

function DownloadButton({ file }: { file: SentFile }) {
  const { t } = useChatHost()
  const { save, busy, able } = useSave(file)
  return (
    <Tooltip content={t('card.download')}>
      <IconButton
        icon={Download}
        aria-label={`${t('card.download')}: ${file.name}`}
        size="sm"
        disabled={!able || busy}
        onClick={save}
      />
    </Tooltip>
  )
}

/** The whole picture, where the app has no place of its own to open a file. */
function WholePicture({
  file,
  small,
  onClose,
}: {
  file: SentFile
  small?: string
  onClose: () => void
}) {
  const { t, readFile } = useChatHost()
  const { save, busy, able } = useSave(file)
  const [whole, setWhole] = useState<string | undefined>(undefined)
  useEffect(() => {
    if (!readFile) return
    let live = true
    let url: string | undefined
    readFile(file.path).then(
      (blob) => {
        if (!live) return
        url = URL.createObjectURL(blob)
        setWhole(url)
      },
      () => undefined,
    )
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.path])
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={file.name} size="xl">
      <DialogBody>
        <img className="ui-picture-whole" src={whole ?? small} alt={file.note ?? file.name} />
      </DialogBody>
      <DialogFooter>
        <Button
          variant="outline"
          leadingIcon={Download}
          loading={busy}
          disabled={!able}
          onClick={save}
        >
          {t('card.download')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

function Card({ file, links }: { file: SentFile; links: FileLinks | null }) {
  const { t, locale } = useChatHost()
  const { save } = useSave(file)
  const meta = [KIND(file.mime, file.name), file.bytes ? sizeWords(file.bytes, t, locale) : null]
    .filter(Boolean)
    .join(' · ')
  // A card opens the file beside the chat. Never as a page of its own: a picture's address
  // opened in a tab would run whatever an SVG carries, with this site's rights.
  const href = links?.href(file.path) ?? undefined
  return (
    <FileCard
      name={file.name}
      meta={meta}
      note={file.note}
      {...(file.mime.startsWith('image/') ? { icon: FileImage } : {})}
      href={href}
      onOpen={href ? () => links?.open(file.path) : save}
      actions={<DownloadButton file={file} />}
    />
  )
}

/** One picture's loading, kept apart from its tile: the list only draws what each one has. */
function Loader({
  file,
  wanted,
  onState,
}: {
  file: SentFile
  wanted: boolean
  onState: (id: string, state: { src?: string; failed?: true }) => void
}) {
  const got = usePicture(file, wanted)
  const tell = useRef(onState)
  tell.current = onState
  useEffect(() => {
    tell.current(file.id, got)
  }, [file.id, got])
  return null
}

export function SentFiles({ files, links }: { files: SentFile[]; links: FileLinks | null }) {
  const { t } = useChatHost()
  const [got, setGot] = useState<Record<string, { src?: string; failed?: true }>>({})
  const [shown, setShown] = useState<SentFile | null>(null)
  const [list, seen] = useSeen()
  const { readThumb, readFile } = useChatHost()
  // An app that reads no files shows none: every file is named by its card.
  const blind = readThumb === undefined && readFile === undefined
  const failed = new Set(
    files.filter((file) => blind || got[file.id]?.failed).map((file) => file.id),
  )
  const { pictures, cards } = splitSent(files, failed)
  const onState = (id: string, state: { src?: string; failed?: true }) =>
    setGot((had) => (had[id] === state ? had : { ...had, [id]: state }))
  return (
    <>
      {/* A picture that became a card is still asked when the stamp changes (#1038): a preview
          that failed once comes back as a tile when it can be had. */}
      {(blind ? [] : files.filter(isPicture)).map((file) => (
        <Loader key={file.id} file={file} wanted={seen} onState={onState} />
      ))}
      <PictureTiles
        listRef={list}
        label={t('card.pictures')}
        openLabel={t('card.openImage')}
        onBroken={(id) => onState(id, { failed: true })}
        onRatio={(id, ratio) => {
          const file = pictures.find((one) => one.id === id)
          if (file) ratios.set(file.path, ratio)
        }}
        items={pictures.map((file) => {
          const href = links?.href(file.path) ?? undefined
          const ratio =
            file.width && file.height ? tileRatio(file.width, file.height) : ratios.get(file.path)
          return {
            id: file.id,
            name: file.name,
            alt: file.note ?? `${t('card.image')}: ${file.name}`,
            ...(got[file.id]?.src ? { src: got[file.id]!.src! } : {}),
            ...(ratio ? { ratio } : {}),
            ...(href ? { href } : {}),
            onOpen: href ? () => links?.open(file.path) : () => setShown(file),
            actions: <DownloadButton file={file} />,
          }
        })}
      />
      {cards.map((file) => (
        <Card key={file.id} file={file} links={links} />
      ))}
      {shown && (
        <WholePicture file={shown} small={got[shown.id]?.src} onClose={() => setShown(null)} />
      )}
    </>
  )
}
