import { CHECKPOINTS, MARATHON_MILES, STORY_INDICES } from '#shared/philly/checkpoints'
import type { ReplayData } from '#shared/philly/toys'
import type { PublicStory } from '#shared/philly/types'

export const PHILLY_HOME = '/lab/philly-wrapped'
/** Tevin's bib, for the "Watch mine" path. */
export const MY_BIB = 21928
/** Tevin's chip time, so the Lab preview can mark his dot without an API call. */
export const MY_CHIP_SECONDS = 17321

export function storyPath(bib: number) {
  return `${PHILLY_HOME}/2026/${bib}`
}

let replayPromise: Promise<ReplayData> | null = null
/** The anonymous replay splits, fetched once per page load (a failed fetch can be retried). */
export function loadReplayData() {
  replayPromise ??= $fetch<ReplayData>('/lab-assets/philly-wrapped/replay-2026.json').catch((err) => {
    replayPromise = null
    throw err
  })
  return replayPromise
}

const numberFormat = new Intl.NumberFormat('en-US')
export const fmt = (n: number) => numberFormat.format(Math.round(n))

/** "Marathon M 30-34" → "M 30–34"; other division names pass through. */
export function divisionLabel(division: string) {
  return division.replace(/^Marathon\s+/i, '').replace(/(\d)-(\d)/, '$1–$2')
}

export function genderLabel(gender: string) {
  return gender === 'F' ? 'women' : gender === 'M' ? 'men' : 'non-binary runners'
}

export function averagePace(story: PublicStory) {
  return story.chipSeconds ? story.chipSeconds / MARATHON_MILES : null
}

export interface Segment {
  label: string
  /** Midpoint of the segment in miles. */
  mile: number
  /** Seconds per mile. */
  pace: number
}

/** Pace for each stretch between story checkpoints the runner has times for. */
export function segments(story: PublicStory): Segment[] {
  const out: Segment[] = []
  let prev = { miles: 0, t: 0 }
  for (const i of STORY_INDICES) {
    const t = story.splits[i]
    const c = CHECKPOINTS[i]!
    if (t == null) continue
    out.push({ label: c.label, mile: (prev.miles + c.miles) / 2, pace: (t - prev.t) / (c.miles - prev.miles) })
    prev = { miles: c.miles, t }
  }
  return out
}

export function checkpointLabel(index: number) {
  return CHECKPOINTS[index]?.label ?? ''
}

/** Checkpoint name that reads in a sentence: "You made it to halfway." */
export function checkpointProse(index: number) {
  const prose: Record<string, string> = { half: 'halfway', '20m': 'mile 20', '1m2go': 'mile 25' }
  const c = CHECKPOINTS[index]
  return c ? (prose[c.key] ?? c.label) : ''
}

export function checkpointMiles(index: number) {
  return CHECKPOINTS[index]?.miles ?? 0
}
