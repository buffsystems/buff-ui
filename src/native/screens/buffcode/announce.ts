import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from 'react-native'
import type { Translate } from '../../i18n.ts'
import type { TimelineItem } from './model.ts'

/**
 * What a chat says aloud to a person who does not see it (#972: R2-17, R23-02): that the agent
 * waits for an answer, and how the turn ended — an answer is ready, it was stopped, it failed.
 * The running line itself is a live region; these are the moments it does not cover.
 */
export function useChatAnnouncements(
  t: Translate,
  running: boolean,
  waiting: boolean,
  items: TimelineItem[],
): void {
  const was = useRef({ running, waiting })
  useEffect(() => {
    const before = was.current
    was.current = { running, waiting }
    if (waiting && !before.waiting)
      return AccessibilityInfo.announceForAccessibility(t('buffcode.sayWaiting'))
    if (before.running && !running) {
      // The newest turn's own line knows how it ended.
      // Only the newest turn's: a plain answer has no line, and the turn before it is not it.
      const from = items.map((item) => item.kind).lastIndexOf('user')
      const turns = items
        .slice(from + 1)
        .filter(
          (item): item is Extract<TimelineItem, { kind: 'activity' }> => item.kind === 'activity',
        )
      const state = turns[turns.length - 1]?.state ?? 'done'
      AccessibilityInfo.announceForAccessibility(
        t(
          state === 'stopped'
            ? 'buffcode.sayStopped'
            : state === 'failed'
              ? 'buffcode.sayFailed'
              : 'buffcode.sayReady',
        ),
      )
    }
  }, [t, running, waiting, items])
}
