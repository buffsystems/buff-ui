// The person's subscription and its usage windows as a screen reads them (#964, #969). Pure shapes.

/** The subscription as the person reads it: the dates are already in their locale. */
export interface CloudSubscription {
  status: 'active' | 'grace' | 'none' | 'blocked'
  /** The plan's name as the service gave it. */
  plan?: string
  /** The day the subscription ends (or ended), written for the person. */
  until?: string
}

/** One usage window: how much is used and when it starts over, in the person's local time. */
export interface CloudWindow {
  id: '5h' | 'week'
  percent: number
  /** When it starts over: a time of today, or a day with its time. */
  resets?: string
  /** `resets` is a time of today: «at 18:30», not «on …». */
  resetsToday?: boolean
}

export interface CloudUsage {
  subscription: CloudSubscription
  windows: CloudWindow[]
  /**
   * By how many percent both windows are larger than the plan's (#1014): the unspent part of the
   * weekly limit, carried over from the weeks before. Absent — the plan's own limits.
   */
  carryPct?: number
  /** The machine's disk, when it is close to full. */
  diskWarning?: number
}
