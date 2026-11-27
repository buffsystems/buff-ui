import { useEffect, useState } from 'react'
import { layoutMode, type LayoutMode, type Pointer } from '../shared/layout.ts'

const COARSE = '(pointer: coarse)'

function read(): LayoutMode {
  if (typeof window === 'undefined') return layoutMode(1440, 'fine')
  const pointer: Pointer = window.matchMedia?.(COARSE).matches ? 'coarse' : 'fine'
  return layoutMode(window.innerWidth, pointer)
}

/**
 * The layout mode of this window (#969), kept current as it is resized, rotated or as the
 * pointer changes (a tablet gets a mouse). The rule itself is `layoutMode`.
 */
export function useLayoutMode(): LayoutMode {
  const [mode, setMode] = useState(read)
  useEffect(() => {
    const sync = () =>
      setMode((prev) => {
        const next = read()
        return Object.keys(next).every(
          (key) => next[key as keyof LayoutMode] === prev[key as keyof LayoutMode],
        )
          ? prev
          : next
      })
    sync()
    window.addEventListener('resize', sync)
    const media = window.matchMedia?.(COARSE)
    media?.addEventListener('change', sync)
    return () => {
      window.removeEventListener('resize', sync)
      media?.removeEventListener('change', sync)
    }
  }, [])
  return mode
}
