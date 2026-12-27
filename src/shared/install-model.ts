/*
  The shared data shapes the native screens are drawn from (#629). Presentational: these are
  what the app hands to a screen, never how it fetched them. Each area keeps its own richer
  types next to its screens; only what several areas share lives here.
*/

/** What a paired peer is: a SaaS organisation, a Community/Enterprise install, a Buff Code machine. */
export type InstallKind = 'saas' | 'ce' | 'ee' | 'machine'

/**
 * The connection state the Home list and every screen banner show.
 * - `online`: live. - `offline`: the cached state is shown read-only, actions are disabled;
 *   `reason` says why when known — the phone cannot reach the gateway, or the install is silent.
 * - `repair`: the pairing was revoked, the person must pair again.
 * - `blockedOrg` / `blockedEe`: the organisation / the Enterprise admin forbade phones.
 * - `orgsGone`: a buff.systems organisation — buff.systems no longer serves organisations
 *   (#1015); the phone can only remove it.
 * - `incompatible`: the install speaks a protocol version the app does not.
 * - `serviceDown`: a Buff Code machine whose service is not running.
 * - `cloud`: a cloud machine that is not live for a reason of its own (see `CloudState`).
 * - `connecting`: the link dropped a moment ago and is coming back (#695) — the app back from
 *   the background; not live, but too soon to call it «no connection».
 */
export type InstallStatus =
  | { kind: 'online' }
  | { kind: 'connecting' }
  | {
      kind: 'offline'
      since: string
      /**
       * `gateway` — the gateway was reached but refused the phone (#901); `detail` says why.
       * `quota` — the pair used up its daily traffic (#916); `since` is when it comes back.
       */
      reason?: 'network' | 'install' | 'gateway' | 'quota'
      detail?: string
    }
  | { kind: 'repair' }
  | { kind: 'blockedOrg' }
  | { kind: 'blockedEe' }
  | { kind: 'orgsGone' }
  | { kind: 'incompatible'; version: string }
  | { kind: 'serviceDown' }
  | { kind: 'cloud'; state: CloudState }

/**
 * Why a cloud machine (#964) is not live, in its own words — it has no computer to look at. One
 * that only wakes is `online` (#1292): it comes by itself, and what is sent waits for it.
 * `noSubscription` — nothing opens it; `blocked` — stopped by the
 * operator; `failed` — it did not start; `silent` — it did not come up in time, the person retries.
 */
export type CloudState = 'noSubscription' | 'blocked' | 'failed' | 'silent'

export interface Install {
  id: string
  kind: InstallKind
  /** The organisation / install name, or the machine's host name. */
  name: string
  /** Where it lives: a domain, or «без входа» / the home install for a machine. */
  detail?: string
  status: InstallStatus
  /** How many items of this install wait for the person. */
  attention: number
  /** A Buff Code machine signed into an install: that install's name (its policy applies). */
  homeInstall?: string
  /** The pair's traffic today (#909), once the gateway told it. */
  usage?: PairUsageView
  /** The person's cloud machine (#964): no computer behind it, its rules are its own. */
  cloud?: boolean
  /** A cloud machine in its reading period: sessions and files open, the models are off. */
  reading?: boolean
  /** The person's cloud machine while the device has no internet (#1292): what is written waits
   *  and goes by itself — the machine is not «away». */
  noInternet?: boolean
  /** Its notifications are off on this phone (#1243). */
  muted?: boolean
}

/** A pair's daily traffic (#909): bytes of the limit; `resets` — the local time it starts over. */
export interface PairUsageView {
  bytes: number
  limit: number
  resets: string
  /** Ran out: the pair is cut off until `resets`. */
  exhausted: boolean
}

/** One line of the attention feed: something that waits for the person, from any install. */
export type AttentionKind =
  'gate' | 'question' | 'permission' | 'bcQuestion' | 'review' | 'research' | 'audit'

export interface AttentionItem {
  id: string
  installId: string
  installName: string
  kind: AttentionKind
  title: string
  subtitle?: string
  /** A relative time label: «5 мин назад». */
  when: string
  /** From the cache of an unavailable install: shown dimmed, the action disabled. */
  stale?: boolean
}

/** A person as the cabinet shows them. */
export interface Person {
  name: string
}

export interface Attachment {
  id: string
  name: string
  /** Bytes, for the size label. */
  size: number
  /** `text` — a pasted text folded into a block, `quote` — a quoted piece of an answer (#1146). */
  kind: 'image' | 'file' | 'text' | 'quote'
  /** The number of its mark in the message's text (#1146): «1» for «[Картинка 1]». */
  mark?: number
  /** A text block's length in lines, said in place of a size. */
  lines?: number
  /** A text block's or a quote's own words (#1146): a press on its mark shows them in place. */
  text?: string
  /** A transfer in progress, 0..1. */
  progress?: number
  /** The picture itself (a data: or file: URI), once the host has it: shown, not just named (#27). */
  preview?: string
  /** A sent picture whose preview has not come yet: its tile holds the place (#1295). */
  pending?: boolean
}

/** Whether a dialog's model sees pictures (#27): the camera and the gallery only where it does. */
export interface PicturePolicy {
  images: boolean
  /** The model, to name in the refusal; null — not known. */
  model: string | null
}

/** Why a screen's read failed: a flag, or the reason the install gave (#739) — shown as is. */
export type LoadFailure = boolean | string

/** Why a pairing did not happen (#630). */
export type PairError =
  'expired' | 'locked' | 'blockedOrg' | 'blockedEe' | 'incompatible' | 'gateway' | 'installOffline'

/** A link out of the app (#745): the host turns it into an address in the app's language. */
export type StarterLink =
  'buffcode-site' | 'buffcode-github' | 'community-site' | 'community-github'
