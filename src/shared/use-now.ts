import { createContext, useContext, useEffect, useState } from 'react'

/** Whether the screen around is the one in front. Told by a host that keeps screens under others. */
export const InSight = createContext(true)

/** The time, told every second while the component is on screen (#1226) and not covered (#1303). */
export function useNow(): number {
  const inSight = useContext(InSight)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!inSight) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [inSight])
  return now
}
