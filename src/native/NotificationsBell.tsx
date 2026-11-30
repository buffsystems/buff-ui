/** @jsxRuntime automatic */
// The notifications in the top bar (#1009): a bell with the unread count, where the drawer's
// «Уведомления» row used to be — the drawer has little room on a phone.
import './strings/sidebar.ts'
import { createContext, useContext, type ReactNode } from 'react'
import { View } from 'react-native'
import { IconButton } from './Button.tsx'
import { Text } from './Text.tsx'
import { useT, useTheme } from './theme.tsx'

/** The count drawn on the bell: past 99 it says «99+». */
export const bellCount = (n: number): string => (n > 99 ? '99+' : String(n))

/** What the bell shows and opens: set once by the app for every top bar with a menu. */
export interface BellState {
  unread: number
  onPress: () => void
}

const Bell = createContext<BellState | null>(null)

export function BellProvider({ value, children }: { value: BellState; children: ReactNode }) {
  return <Bell.Provider value={value}>{children}</Bell.Provider>
}

/** The bell of a top bar that has the menu; nothing where the app has not set one. */
export function TopBarBell() {
  const bell = useContext(Bell)
  return bell ? <NotificationsBell unread={bell.unread} onPress={bell.onPress} /> : null
}

export function NotificationsBell({ unread, onPress }: BellState) {
  const t = useT()
  const theme = useTheme()
  return (
    <View>
      <IconButton
        icon="bell"
        label={
          unread > 0 ? t('sidebar.notificationsUnread', { n: unread }) : t('sidebar.notifications')
        }
        onPress={onPress}
      />
      {unread > 0 && (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{
            position: 'absolute',
            top: 4,
            right: 2,
            minWidth: 18,
            height: 18,
            paddingHorizontal: 4,
            borderRadius: 9,
            backgroundColor: theme.colors.destructive,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            variant="caption"
            style={{
              color: theme.colors.destructiveForeground,
              fontSize: 10,
              lineHeight: 12,
              fontWeight: '700',
            }}
          >
            {bellCount(unread)}
          </Text>
        </View>
      )}
    </View>
  )
}
