// What the stories of a chat's own icon show (#1241): the sidebar's chats, some pinned and some
// marked.
import type { SidebarChat } from '../../src/shared/sidebar/menu.ts'
import { CHATS } from './fixtures.ts'

const MARKS: Record<string, Partial<SidebarChat>> = {
  c5: { pinned: true, pinOrder: 0, icon: { type: 'emoji', emoji: '🚀' } },
  c2: { pinned: true, pinOrder: 1, icon: { type: 'lucide', name: 'Server', color: 'purple' } },
  c4: { pinned: true, pinOrder: 2 },
  c1: { icon: { type: 'emoji', emoji: '🍂' } },
  c3: { icon: { type: 'lucide', name: 'Mail', color: 'orange' } },
  c8: { icon: { type: 'emoji', emoji: '🎨' }, unread: 3 },
  c9: { icon: { type: 'lucide', name: 'Landmark', color: 'green' }, state: 'error' },
  c10: { icon: { type: 'none' } },
  c11: { icon: { type: 'emoji', emoji: '🚀' } },
}

export const MARKED: SidebarChat[] = CHATS.map((c) => ({ ...c, ...MARKS[c.id] }))
