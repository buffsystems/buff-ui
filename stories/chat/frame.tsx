// The frame of the chat stories (#969): the page fills the window, as an app does, and the
// package speaks the language picked in the toolbar (`make shots` photographs both).
import type { Decorator } from '@storybook/react-vite'
import { useEffect } from 'react'
import { BrandMark, LocaleProvider, useLocale, type Locale } from '../../src/react/index.ts'
import { chatWords, type ChatWords } from './words.ts'

function Fill({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add('sb-fill')
    return () => document.documentElement.classList.remove('sb-fill')
  }, [])
  return <>{children}</>
}

/** A story as an app's whole window. */
export const appFrame: Decorator = (Story, context) => (
  <LocaleProvider locale={(context.globals.locale as Locale) ?? 'ru'}>
    <Fill>
      <Story />
    </Fill>
  </LocaleProvider>
)

/** A story of one component, in the toolbar's language. */
export const localeFrame: Decorator = (Story, context) => (
  <LocaleProvider locale={(context.globals.locale as Locale) ?? 'ru'}>
    <Story />
  </LocaleProvider>
)

export function useChatWords(): ChatWords {
  return chatWords(useLocale())
}

/** The product's mark, as the app shows it. */
export function Mark() {
  return <BrandMark size={32} />
}
