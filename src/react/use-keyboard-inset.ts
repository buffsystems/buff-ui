import { useEffect } from 'react'
import { keyboardInset } from '../shared/keyboard.ts'

/**
 * Keeps `--ui-keyboard` on the page's root at the height the on-screen keyboard covers (#969),
 * so a full-height surface can end above it (`.ui-shell` does). Browsers that shrink the page
 * themselves (`interactive-widget=resizes-content`) report nothing covered and the variable
 * stays unset. Where the browser instead scrolls the page under the keyboard, the page is put
 * back to its top: the surface is already as short as what is left in sight.
 */
export function useKeyboardInset(): void {
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const root = document.documentElement
    const sync = () => {
      const covered = keyboardInset({
        windowHeight: window.innerHeight,
        viewHeight: view.height,
        scale: view.scale,
      })
      if (covered > 0) {
        root.style.setProperty('--ui-keyboard', `${covered}px`)
        if (view.offsetTop > 0) window.scrollTo(0, 0)
      } else root.style.removeProperty('--ui-keyboard')
    }
    sync()
    view.addEventListener('resize', sync)
    view.addEventListener('scroll', sync)
    return () => {
      view.removeEventListener('resize', sync)
      view.removeEventListener('scroll', sync)
      root.style.removeProperty('--ui-keyboard')
    }
  }, [])
}
