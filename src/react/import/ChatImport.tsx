/** @jsxRuntime automatic */
import { useState, type DragEvent } from 'react'
import { Archive, Brain, ExternalLink, Pencil, Trash2, Upload } from 'lucide-react'
import { Accordion, AccordionItem } from '../Accordion.tsx'
import { Button } from '../Button.tsx'
import { Callout } from '../Callout.tsx'
import { ConfirmDialog } from '../ConfirmDialog.tsx'
import { CopyField } from '../CopyField.tsx'
import { Input, Textarea } from '../Field.tsx'
import { SettingsGroup, SettingsRow } from '../SettingsLayout.tsx'
import { useLocale } from '../locale.tsx'
import {
  IMPORT_GUIDES,
  IMPORT_SOURCE_NAMES,
  IMPORT_SOURCES,
  importProgress,
  type ImportView,
} from '../../shared/import-model.ts'
import type { Locale } from '../../shared/locale.ts'
import { tr } from './strings.ts'

type T = ReturnType<typeof tr>

const titleOf = (view: ImportView, t: T) =>
  view.source
    ? t('from', { source: IMPORT_SOURCE_NAMES[view.source] })
    : t('file', { file: view.file })

function Bar({ value }: { value: number }) {
  return (
    <div
      className="ui-import__bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <div className="ui-import__bar-value" style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

/**
 * Import of chats from other AI services (#973), as a settings section of the web client and of the
 * window: the archive a service exported becomes chats of the machine. The host picks the file and
 * talks to the machine; this draws the way through and what came of it.
 */
export function ChatImport({
  locale: localeProp,
  imports,
  loading = false,
  failed = false,
  disabled = false,
  uploading,
  memoryPrompt,
  when,
  onChoose,
  onDropFile,
  onOpenLink,
  onOpenProject,
  onRenameProject,
  onRemove,
  onMemoryAdd,
  onRetry,
}: {
  locale?: Locale
  /** Fresh first. */
  imports: ImportView[]
  loading?: boolean
  failed?: boolean
  /** The machine is not reachable: nothing can be started. */
  disabled?: boolean
  uploading?: { name: string; progress: number }
  memoryPrompt?: string
  /** «12 марта, 14:05» — when an import started, as the host words it. */
  when: (ms: number) => string
  onChoose?: () => void
  /** A file dropped on the section (the web; the window picks by path). */
  onDropFile?: (file: File) => void
  onOpenLink?: (url: string) => void
  onOpenProject?: (id: string) => void
  onRenameProject?: (id: string, name: string) => void
  onRemove?: (id: string) => void
  /** The pasted answer; resolves with how many notes were added. */
  onMemoryAdd?: (text: string) => Promise<number>
  onRetry?: () => void
}) {
  const locale = useLocale(localeProp)
  const t = tr(locale)
  const [dragging, setDragging] = useState(false)
  const [answer, setAnswer] = useState('')
  const [added, setAdded] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [removing, setRemoving] = useState<ImportView | null>(null)
  const running = imports.find((i) => i.state === 'running')
  const busy = !!uploading || !!running
  const drop = onDropFile && !disabled && !busy
  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file && drop) onDropFile(file)
  }
  return (
    <div
      className="ui-import"
      data-dragging={dragging || undefined}
      onDragOver={drop ? (e) => (e.preventDefault(), setDragging(true)) : undefined}
      onDragLeave={drop ? () => setDragging(false) : undefined}
      onDrop={drop ? onDrop : undefined}
    >
      <SettingsGroup hint={t('lead')}>
        {uploading ? (
          <div className="ui-import__progress">
            <span>{t('uploading', { name: uploading.name })}</span>
            <Bar value={uploading.progress} />
          </div>
        ) : running ? (
          <div className="ui-import__progress">
            <strong>{t('running')}</strong>
            <span className="ui-import__muted">
              {running.total
                ? t('runningOf', { passed: running.passed, total: running.total })
                : t('reading')}
            </span>
            <Bar value={importProgress(running)} />
          </div>
        ) : (
          <div className="ui-import__choose">
            <Button variant="primary" leadingIcon={Upload} disabled={disabled} onClick={onChoose}>
              {t('choose')}
            </Button>
            <span className="ui-import__muted">{t('chooseHint')}</span>
          </div>
        )}
      </SettingsGroup>

      <SettingsGroup title={t('howTo')}>
        <Accordion type="single" collapsible>
          {IMPORT_SOURCES.map((source) => (
            <AccordionItem key={source} value={source} title={IMPORT_SOURCE_NAMES[source]}>
              <ol className="ui-import__steps">
                {IMPORT_GUIDES[source].steps[locale].map((step, n) => (
                  <li key={n}>{step}</li>
                ))}
              </ol>
              {onOpenLink && (
                <Button
                  variant="link"
                  size="sm"
                  trailingIcon={ExternalLink}
                  onClick={() => onOpenLink(IMPORT_GUIDES[source].link)}
                >
                  {t('open', { source: IMPORT_SOURCE_NAMES[source] })}
                </Button>
              )}
            </AccordionItem>
          ))}
        </Accordion>
      </SettingsGroup>

      {loading ? null : failed ? (
        <Callout
          tone="warn"
          action={
            onRetry ? (
              <Button size="sm" onClick={onRetry}>
                {t('retry')}
              </Button>
            ) : undefined
          }
        >
          {t('loadFailed')}
        </Callout>
      ) : imports.length > 0 ? (
        <SettingsGroup title={t('history')}>
          <Accordion type="single" collapsible>
            {imports.map((view) => (
              <AccordionItem
                key={view.id}
                value={view.id}
                title={
                  <span className="ui-import__title">
                    <Archive aria-hidden className="ui-import__icon" />
                    <span>
                      <span className="ui-import__name">{`${titleOf(view, t)} · ${when(view.started)}`}</span>
                      <span className="ui-import__muted">
                        {view.state === 'failed'
                          ? `${t('failed')}: ${view.error ?? ''}`
                          : view.state === 'running'
                            ? t('running')
                            : view.imported === 0 && view.skipped > 0
                              ? t('allSkipped', { n: view.skipped })
                              : t('summary', {
                                  chats: view.imported,
                                  projects: view.projects.length,
                                  notes: view.memory,
                                })}
                      </span>
                    </span>
                  </span>
                }
              >
                <ImportDetails
                  view={view}
                  t={t}
                  disabled={disabled}
                  onOpenProject={onOpenProject}
                  onRenameProject={onRenameProject}
                  onRemove={onRemove ? () => setRemoving(view) : undefined}
                />
              </AccordionItem>
            ))}
          </Accordion>
        </SettingsGroup>
      ) : null}

      <SettingsGroup title={t('memory')} hint={t('memoryHint')}>
        <div className="ui-import__memory">
          {added !== null && <Callout tone="ok">{t('memoryAdded', { n: added })}</Callout>}
          <span>1. {t('memoryStep1')}</span>
          {memoryPrompt !== undefined && <CopyField value={memoryPrompt} multiline />}
          <span>2. {t('memoryStep2')}</span>
          <Textarea
            rows={5}
            value={answer}
            placeholder={t('memoryAnswer')}
            aria-label={t('memoryAnswer')}
            onChange={(e) => setAnswer(e.target.value)}
          />
          <div>
            <Button
              leadingIcon={Brain}
              disabled={disabled || !answer.trim() || !onMemoryAdd}
              loading={adding}
              onClick={async () => {
                if (!onMemoryAdd) return
                setAdding(true)
                try {
                  setAdded(await onMemoryAdd(answer))
                  setAnswer('')
                } finally {
                  setAdding(false)
                }
              }}
            >
              {t('memoryAdd')}
            </Button>
          </div>
        </div>
      </SettingsGroup>

      <ConfirmDialog
        open={!!removing}
        title={t('removeTitle')}
        message={t('removeBody')}
        confirmLabel={t('remove')}
        danger
        onConfirm={() => {
          if (removing) onRemove?.(removing.id)
          setRemoving(null)
        }}
        onCancel={() => setRemoving(null)}
      />
    </div>
  )
}

function ImportDetails({
  view,
  t,
  disabled,
  onOpenProject,
  onRenameProject,
  onRemove,
}: {
  view: ImportView
  t: T
  disabled: boolean
  onOpenProject?: (id: string) => void
  onRenameProject?: (id: string, name: string) => void
  onRemove?: () => void
}) {
  const [naming, setNaming] = useState<{ id: string; name: string } | null>(null)
  if (view.state === 'failed')
    return (
      <div className="ui-import__details">
        <Callout tone="crit">{view.error ?? t('failed')}</Callout>
        {onRemove && (
          <div>
            <Button
              variant="ghost"
              size="sm"
              leadingIcon={Trash2}
              disabled={disabled}
              onClick={onRemove}
            >
              {t('remove')}
            </Button>
          </div>
        )}
      </div>
    )
  return (
    <div className="ui-import__details">
      {view.state === 'running' && <Bar value={importProgress(view)} />}
      <dl className="ui-import__counts">
        <dt>{t('chats')}</dt>
        <dd>{view.imported}</dd>
        <dt>{t('personal')}</dt>
        <dd>{view.personal}</dd>
        <dt>{t('notes')}</dt>
        <dd>{view.memory}</dd>
        {view.skipped > 0 && (
          <>
            <dt>{t('skipped')}</dt>
            <dd>{view.skipped}</dd>
          </>
        )}
      </dl>
      {view.projects.length > 0 && <h5 className="ui-import__subtitle">{t('projects')}</h5>}
      {view.projects.map((p) =>
        naming?.id === p.id ? (
          <form
            key={p.id}
            className="ui-import__rename"
            onSubmit={(e) => {
              e.preventDefault()
              if (naming.name.trim()) onRenameProject?.(p.id, naming.name.trim())
              setNaming(null)
            }}
          >
            <Input
              aria-label={t('name')}
              value={naming.name}
              autoFocus
              onChange={(e) => setNaming({ id: p.id, name: e.target.value })}
            />
            <Button type="submit" size="sm" variant="primary" disabled={!naming.name.trim()}>
              {t('save')}
            </Button>
          </form>
        ) : (
          <SettingsRow
            key={p.id}
            label={p.name}
            hint={p.unnamed ? t('unnamed') : t('projectChats', { n: p.chats })}
          >
            {p.unnamed && onRenameProject && (
              <Button
                size="sm"
                variant="ghost"
                leadingIcon={Pencil}
                disabled={disabled}
                onClick={() => setNaming({ id: p.id, name: p.name })}
              >
                {t('rename')}
              </Button>
            )}
            {onOpenProject && (
              <Button size="sm" disabled={disabled} onClick={() => onOpenProject(p.id)}>
                {t('openProject')}
              </Button>
            )}
          </SettingsRow>
        ),
      )}
      {view.missing.pictures + view.missing.files > 0 && (
        <Callout tone="neutral">
          {t('missing', { pictures: view.missing.pictures, files: view.missing.files })}
        </Callout>
      )}
      {onRemove && view.state !== 'running' && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            leadingIcon={Trash2}
            disabled={disabled}
            onClick={onRemove}
          >
            {t('remove')}
          </Button>
        </div>
      )}
    </div>
  )
}
