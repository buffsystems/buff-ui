// The transcript's density (#969, plan §2.5): how much of the agent's work is in sight. Pure.
export const DENSITIES = ['normal', 'thinking', 'verbose'] as const
export type Density = (typeof DENSITIES)[number]

/** Kept per browser under this key. */
export const DENSITY_KEY = 'prefs.density'

export type DensityEvent = { type: 'cycle' } | { type: 'set'; density: Density }

export function density(state: Density, event: DensityEvent): Density {
  if (event.type === 'set') return event.density
  return DENSITIES[(DENSITIES.indexOf(state) + 1) % DENSITIES.length]!
}

export function parseDensity(raw: string | null): Density {
  return (DENSITIES as readonly string[]).includes(raw ?? '') ? (raw as Density) : 'normal'
}

/** Whether a turn's steps are open before the person touches them: Verbose opens the newest. */
export const opensByDefault = (d: Density, newest: boolean): boolean => d === 'verbose' && newest

/** Whether the model's reasoning is shown as text (not only «thought for N s»). */
export const showsReasoning = (d: Density): boolean => d !== 'normal'

/** Whether a step row opens what it took and gave. */
export const showsDetails = (d: Density): boolean => d === 'verbose'
