// The side panel's content on fixtures (#969): the chat's files, and a file shown in place.
import { useState } from 'react'
import { Download, Ellipsis, ExternalLink, FolderPlus, Upload } from 'lucide-react'
import {
  Button,
  FileList,
  FileListBar,
  FileListSkeleton,
  FilePreview,
  FilePreviewImage,
  FilePreviewNote,
  FilePreviewPage,
  FilePreviewText,
  FileRow,
  IconButton,
  Switch,
  Tooltip,
} from '../../src/react/index.ts'
import { useChatWords } from './frame.tsx'

export type PanelView =
  'empty' | 'files' | 'loading' | 'renaming' | 'text' | 'image' | 'page' | 'big'

const PICTURE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><rect width="320" height="240" fill="#f4f1ea"/><circle cx="160" cy="120" r="70" fill="#c0562b"/><path d="M130 120c0-20 60-20 60 0s-60 20-60 0z" fill="#f4f1ea"/></svg>',
  )
const PAGE =
  'data:text/html;utf8,' +
  encodeURIComponent(
    '<!doctype html><meta charset="utf-8"><body style="font:16px system-ui;margin:2rem"><h1>Coffee</h1><p>Open daily, 8–20.</p><button>Order</button></body>',
  )
const TEXT = `# Отчёт / Report

| Категория | Сумма |
|-----------|-------|
| Продукты  | 18 400 |
| Транспорт | 4 250 |

Самая длинная строка файла нарочно не помещается в панель и прокручивается внутри блока, а не вместе со страницей.
`

function Menu() {
  const w = useChatWords()
  return <IconButton icon={Ellipsis} aria-label={w.fileActions} size="sm" />
}

export function PanelFiles({ view }: { view: PanelView }) {
  const w = useChatWords()
  const [open, setOpen] = useState(true)
  const [hidden, setHidden] = useState(false)
  if (view === 'loading') return <FileListSkeleton label={w.filesLoading} />
  return (
    <div className="sb-stack" style={{ gap: 8 }}>
      <FileListBar>
        <Button size="sm" variant="outline" leadingIcon={Upload}>
          {w.upload}
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={FolderPlus}>
          {w.newFolder}
        </Button>
        <label className="sb-row" style={{ marginLeft: 'auto', gap: 8 }}>
          <span className="ui-note">{w.showHidden}</span>
          <Switch checked={hidden} onCheckedChange={setHidden} />
        </label>
      </FileListBar>
      <FileList label={w.panelFiles}>
        {hidden && <FileRow name=".config" kind="directory" date={w.dates[4]} onOpen={() => {}} />}
        <FileRow
          name="pictures"
          kind="directory"
          date={w.dates[0]}
          open={open}
          onOpen={() => setOpen(!open)}
          actions={<Menu />}
        >
          <FileList nested>
            <FileRow
              name="logo-coffee.png"
              kind="file"
              size={w.sizes[1]}
              date={w.dates[1]}
              current
              onOpen={() => {}}
              actions={<Menu />}
            />
          </FileList>
        </FileRow>
        <FileRow
          name="report.md"
          kind="file"
          size={w.sizes[2]}
          date={w.dates[2]}
          editing={view === 'renaming'}
          renameLabel={w.fileName}
          onOpen={() => {}}
          actions={<Menu />}
        />
        <FileRow
          name="index.html"
          kind="file"
          size={w.sizes[3]}
          date={w.dates[3]}
          onOpen={() => {}}
          actions={<Menu />}
        />
        <FileRow
          name="выписка-банка-за-октябрь-2026-полная-версия.csv"
          kind="file"
          size={w.sizes[4]}
          date={w.dates[4]}
          onOpen={() => {}}
          actions={<Menu />}
        />
      </FileList>
    </div>
  )
}

export function PanelPreview({ view }: { view: PanelView }) {
  const w = useChatWords()
  const actions = (
    <>
      <Tooltip content={w.openInTab}>
        <IconButton icon={ExternalLink} aria-label={w.openInTab} size="sm" />
      </Tooltip>
      <Tooltip content={w.download}>
        <IconButton icon={Download} aria-label={w.download} size="sm" />
      </Tooltip>
    </>
  )
  if (view === 'image')
    return (
      <FilePreview name="logo-coffee.png" meta={w.previewMeta} actions={actions}>
        <FilePreviewImage src={PICTURE} alt="logo-coffee.png" />
      </FilePreview>
    )
  if (view === 'page')
    return (
      <FilePreview name="index.html" meta={w.pageMeta} actions={actions}>
        <FilePreviewPage src={PAGE} title="index.html" />
      </FilePreview>
    )
  if (view === 'big')
    return (
      <FilePreview
        name="выписка-банка-за-октябрь-2026-полная-версия.csv"
        meta={w.sizes[4]}
        actions={actions}
        progress={40}
        progressLabel={w.downloading}
      >
        <FilePreviewNote>{w.tooBig}</FilePreviewNote>
      </FilePreview>
    )
  return (
    <FilePreview name="report.md" meta={w.textMeta} actions={actions}>
      <FilePreviewText text={TEXT} label="report.md" />
    </FilePreview>
  )
}
