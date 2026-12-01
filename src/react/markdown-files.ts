// What a Markdown text learns about the files it names (#1047, #1048): which paths are files that
// are there, and the pictures read for it. Asked once a render has named them; each answer draws
// the text again. A path is a link only once its file is known to be there.
import { useEffect, useRef, useState } from 'react'

export interface FileFacts {
  /** Changes when something was learned: the text is drawn again. */
  version: number
  /** Whether pictures are read at all. */
  reads: boolean
  /** `pathHref` narrowed to files that are there; an unknown path is noted to be asked. */
  gate: (href: (path: string) => string | null) => (path: string) => string | null
  /** A picture's address once read; undefined — being read (noted to be asked); null — none. */
  picture: (path: string) => string | null | undefined
  /** Asks what the last render named and nobody has asked yet. */
  ask: () => void
}

export function useFileFacts(
  exists: ((paths: string[]) => Promise<ReadonlySet<string>>) | undefined,
  read: ((path: string) => Promise<Blob>) | undefined,
): FileFacts {
  const [version, setVersion] = useState(0)
  const state = useRef({
    there: new Map<string, boolean>(),
    pictures: new Map<string, string | null>(),
    asked: new Set<string>(),
    paths: new Set<string>(),
    reading: new Set<string>(),
    alive: true,
  })
  const calls = useRef({ exists, read })
  calls.current = { exists, read }
  useEffect(() => {
    const s = state.current
    s.alive = true
    return () => {
      s.alive = false
      s.pictures.forEach((url) => url && URL.revokeObjectURL(url))
    }
  }, [])
  const s = state.current
  const learnt = () => s.alive && setVersion((v) => v + 1)
  return {
    version,
    reads: read !== undefined,
    gate: (href) => (path) => {
      const to = href(path)
      if (to === null || !calls.current.exists) return to
      const there = s.there.get(path)
      if (there === undefined && !s.asked.has(path)) s.paths.add(path)
      return there ? to : null
    },
    picture: (path) => {
      if (s.pictures.has(path)) return s.pictures.get(path)
      if (!s.reading.has(path)) s.paths.add(`\0${path}`)
      return undefined
    },
    ask: () => {
      const named = [...s.paths]
      s.paths.clear()
      const paths = named.filter((p) => !p.startsWith('\0'))
      const pictures = named.filter((p) => p.startsWith('\0')).map((p) => p.slice(1))
      const { exists: check, read: load } = calls.current
      if (paths.length && check) {
        paths.forEach((p) => s.asked.add(p))
        void check(paths)
          .then(
            (there) => paths.forEach((p) => s.there.set(p, there.has(p))),
            () => paths.forEach((p) => s.there.set(p, false)),
          )
          .then(learnt)
      }
      for (const path of pictures) {
        if (!load || s.reading.has(path)) continue
        s.reading.add(path)
        void load(path)
          .then(
            (blob) => (blob.size ? URL.createObjectURL(blob) : null),
            () => null,
          )
          .then((url) => {
            if (!s.alive) return url && URL.revokeObjectURL(url)
            s.pictures.set(path, url)
            learnt()
          })
      }
    },
  }
}
