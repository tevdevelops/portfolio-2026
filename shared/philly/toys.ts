import { CHECKPOINTS, STORY_INDICES } from './checkpoints.ts'
import type { RunnerStory } from './types.ts'

/** Every finisher's elapsed seconds at each story checkpoint, flattened, in no particular order. */
export interface ReplayData {
  /** Miles at each story checkpoint. */
  miles: number[]
  /** Checkpoints per runner. */
  stride: number
  splits: number[]
}

/** Median pace (s/mi) for each story stretch, for the whole field and by group. */
export interface MedianData {
  labels: string[]
  all: number[]
  gender: Record<string, number[]>
  division: Record<string, number[]>
}

const FINISH = STORY_INDICES[STORY_INDICES.length - 1]!

/**
 * A finisher's elapsed time at every story checkpoint. Gaps are filled by distance
 * between the known times, and the finish is always the chip time.
 */
export function fillStorySplits(splits: (number | null)[], chipSeconds: number): number[] {
  const known = [{ m: 0, t: 0 }]
  for (const i of STORY_INDICES) {
    const t = splits[i]
    if (i !== FINISH && t != null && t < chipSeconds) known.push({ m: CHECKPOINTS[i]!.miles, t })
  }
  known.push({ m: CHECKPOINTS[FINISH]!.miles, t: chipSeconds })

  return STORY_INDICES.map((i) => {
    const m = CHECKPOINTS[i]!.miles
    const exact = known.find((k) => k.m === m)
    if (exact) return exact.t
    const after = known.findIndex((k) => k.m > m)
    const a = known[after - 1]!
    const b = known[after]!
    return Math.round(a.t + ((m - a.m) / (b.m - a.m)) * (b.t - a.t))
  })
}

/** Pace (s/mi) for each story stretch; null where either end has no time. */
export function stretchPaces(splits: (number | null)[]): (number | null)[] {
  let prev: { t: number; m: number } | null = { t: 0, m: 0 }
  return STORY_INDICES.map((i) => {
    const t = splits[i]
    const m = CHECKPOINTS[i]!.miles
    const pace = t != null && prev ? (t - prev.t) / (m - prev.m) : null
    prev = t != null ? { t, m } : null
    return pace
  })
}

/**
 * Distance covered at `time` by a runner whose story-checkpoint times start at `offset`
 * in `splits`, moving at an even pace between checkpoints; the full distance once done.
 */
export function milesAt(splits: ArrayLike<number>, offset: number, miles: number[], time: number): number {
  let prevT = 0
  let prevM = 0
  for (let k = 0; k < miles.length; k++) {
    const st = splits[offset + k]!
    if (time < st) return prevM + ((Math.max(0, time) - prevT) / (st - prevT)) * (miles[k]! - prevM)
    prevT = st
    prevM = miles[k]!
  }
  return miles[miles.length - 1] ?? 0
}

/** Groups smaller than this get no median of their own. */
const MIN_GROUP = 20

function medianPaces(group: number[][]): number[] {
  return STORY_INDICES.map((_, k) => {
    const col = group.map((p) => p[k]!).sort((a, b) => a - b)
    return Math.round(col[Math.floor(col.length / 2)]!)
  })
}

/** Anonymous data for Race replay and Pace compare. Holds no names or bibs. */
export function buildToyData(stories: RunnerStory[]): { replay: ReplayData; medians: MedianData } {
  const finishers = stories
    .filter((s) => s.chipSeconds != null)
    .map((s) => ({ gender: s.gender, division: s.division, splits: fillStorySplits(s.splits, s.chipSeconds!) }))

  // Shuffle so a runner's position in the file says nothing about them.
  for (let i = finishers.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[finishers[i], finishers[j]] = [finishers[j]!, finishers[i]!]
  }

  const miles = STORY_INDICES.map((i) => CHECKPOINTS[i]!.miles)
  const paces = finishers.map((f) => ({
    ...f,
    paces: f.splits.map((t, k) => (t - (f.splits[k - 1] ?? 0)) / (miles[k]! - (miles[k - 1] ?? 0))),
  }))
  const by = (key: 'gender' | 'division') => {
    const groups = new Map<string, number[][]>()
    for (const p of paces) groups.set(p[key], [...(groups.get(p[key]) ?? []), p.paces])
    return Object.fromEntries([...groups].filter(([, g]) => g.length >= MIN_GROUP).map(([k, g]) => [k, medianPaces(g)]))
  }

  return {
    replay: { miles, stride: STORY_INDICES.length, splits: finishers.flatMap((f) => f.splits) },
    medians: {
      labels: STORY_INDICES.map((i) => CHECKPOINTS[i]!.label),
      all: medianPaces(paces.map((p) => p.paces)),
      gender: by('gender'),
      division: by('division'),
    },
  }
}
