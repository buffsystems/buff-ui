import { useMemo, useRef } from 'react'

type Handler = (...args: never[]) => unknown

/**
 * Handlers for rows that are redrawn only when they change (#1303): the screen hands new functions
 * on every render, the rows keep one of each, and it calls the latest. A handler that is not given
 * is not there; one that comes or goes makes a new set — a row shows its button by it.
 */
export function useSteady<T extends { [K in keyof T]?: Handler | undefined }>(handlers: T): T {
  const latest = useRef(handlers)
  latest.current = handlers
  const given = (Object.keys(handlers) as (keyof T & string)[])
    .filter((key) => handlers[key])
    .join(' ')
  return useMemo(() => {
    const steady: Record<string, Handler> = {}
    for (const key of given ? given.split(' ') : [])
      steady[key] = (...args) => (latest.current[key as keyof T] as Handler | undefined)?.(...args)
    return steady as T
  }, [given])
}
