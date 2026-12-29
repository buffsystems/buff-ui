import {
  createElement,
  isValidElement,
  memo,
  useMemo,
  useRef,
  type ComponentType,
  type ReactNode,
} from 'react'
import { sameValue } from '../shared/kept-items.ts'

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

/** What two renders were given says the same: an element is the same one, a value is compared. */
function sameGiven(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.is(a[key], b[key]) ||
        (Object.hasOwn(b, key) &&
          !isValidElement(a[key]) &&
          !isValidElement(b[key]) &&
          sameValue(a[key], b[key])),
    )
  )
}

/**
 * The component drawn again only when what it shows changes (#1303): a screen told of every word of
 * an answer hands its parts new functions and equal lists each time. A function among the props must
 * be a press: the part calls the newest one, but is not drawn again for it.
 */
export function steady<P extends object>(Part: (props: P) => ReactNode): (props: P) => ReactNode {
  const Drawn = memo(Part as ComponentType<object>, (was, now) =>
    sameGiven(was as Record<string, unknown>, now as Record<string, unknown>),
  )
  return function Steady(props: P) {
    const presses = Object.fromEntries(
      Object.entries(props).filter(([, value]) => typeof value === 'function'),
    ) as Record<string, Handler>
    return createElement(Drawn, { ...props, ...useSteady(presses) })
  }
}
