import { CHECKPOINTS, MARATHON_MILES, STORY_INDICES } from './checkpoints.ts'
import { classifyPersona } from './persona.ts'
import { fillStorySplits } from './toys.ts'
import type { BiggestMove, FieldData, Furthest, RawRunner, RunnerStory } from './types.ts'

/** Faster than this between two timing points is a timing glitch, not a runner (the world record is ~4:35/mile). */
const FASTEST_PLAUSIBLE_PACE = 240
/**
 * For finishers, a stretch run at under 0.6× or over 3× their own average pace is a misread
 * mat, not a surge or a walk break (checked against the 2026 field).
 */
const PACE_RATIO = { min: 0.6, max: 3 }

/**
 * Drops split times that go backwards, land at or after the finish, or imply a pace that
 * is impossible or wildly off the runner's own average. The finish split is always the
 * chip time when there is one; DNF rows sometimes carry a stray finish, which is ignored.
 */
export function sanitizeSplits(splits: (number | null)[], chipSeconds: number | null): (number | null)[] {
  const out: (number | null)[] = CHECKPOINTS.map(() => null)
  const average = chipSeconds != null ? chipSeconds / MARATHON_MILES : null
  let prevTime = 0
  let prevMiles = 0
  CHECKPOINTS.forEach((c, i) => {
    const isFinish = c.key === 'finish'
    const t = isFinish ? chipSeconds : splits[i]
    if (t == null || t <= prevTime) return
    const pace = (t - prevTime) / (c.miles - prevMiles)
    if (!isFinish) {
      if (pace < FASTEST_PLAUSIBLE_PACE) return
      if (chipSeconds != null && t >= chipSeconds) return
      if (average != null && (pace < average * PACE_RATIO.min || pace > average * PACE_RATIO.max)) return
    }
    out[i] = t
    prevTime = t
    prevMiles = c.miles
  })
  return out
}

/** Competition ranking ("1, 2, 2, 4") of the values present; returns bib → rank. */
export function rankBy<T extends { bib: number }>(items: T[], value: (item: T) => number | null): Map<number, number> {
  const timed = items
    .map((item) => ({ bib: item.bib, v: value(item) }))
    .filter((x): x is { bib: number; v: number } => x.v != null)
    .sort((a, b) => a.v - b.v)
  const ranks = new Map<number, number>()
  timed.forEach((x, i) => {
    const prev = timed[i - 1]
    ranks.set(x.bib, prev && prev.v === x.v ? ranks.get(prev.bib)! : i + 1)
  })
  return ranks
}

/**
 * The consecutive pair of story checkpoints where the runner gained the most places.
 * Null when they never gained any.
 */
export function findBiggestMove(ranks: (number | null)[]): BiggestMove | null {
  let best: BiggestMove | null = null
  for (let k = 1; k < STORY_INDICES.length; k++) {
    const from = STORY_INDICES[k - 1]!
    const to = STORY_INDICES[k]!
    const a = ranks[from]
    const b = ranks[to]
    if (a == null || b == null) continue
    const passed = a - b
    if (passed > 0 && (!best || passed > best.passed)) best = { from, to, passed }
  }
  return best
}

export function findFurthest(splits: (number | null)[]): Furthest | null {
  for (let i = splits.length - 1; i >= 0; i--) {
    const s = splits[i]
    if (s != null) return { index: i, seconds: s }
  }
  return null
}

/** Computes every runner's story against the whole field, plus the anonymous field data. */
export function buildStories(raw: RawRunner[], year: number): { stories: RunnerStory[]; field: FieldData } {
  const runners = raw.map((r) => ({ ...r, splits: sanitizeSplits(r.splits, r.chipSeconds) }))
  const finishers = runners.filter((r) => r.chipSeconds != null)

  // Checkpoint ranks are among finishers only, on gap-filled times. Ranking everyone who has
  // a time at a mat would measure which mats missed reads (30K logged ~900 fewer people
  // than 25K), not who passed whom. The finish rank is then exactly the overall place.
  const filled = new Map(finishers.map((r) => [r.bib, fillStorySplits(r.splits, r.chipSeconds!)]))
  const storyRanks = STORY_INDICES.map((_, k) => rankBy(finishers, (r) => filled.get(r.bib)![k]!))
  const overall = rankBy(finishers, (r) => r.chipSeconds)

  const genderTotals = new Map<string, number>()
  const divisionTotals = new Map<string, number>()
  for (const r of finishers) {
    genderTotals.set(r.gender, (genderTotals.get(r.gender) ?? 0) + 1)
    divisionTotals.set(r.division, (divisionTotals.get(r.division) ?? 0) + 1)
  }
  const genderPlace = new Map<number, number>()
  for (const g of genderTotals.keys()) {
    for (const [bib, rank] of rankBy(finishers.filter((r) => r.gender === g), (r) => r.chipSeconds)) {
      genderPlace.set(bib, rank)
    }
  }
  const divisionPlace = new Map<number, number>()
  for (const d of divisionTotals.keys()) {
    for (const [bib, rank] of rankBy(finishers.filter((r) => r.division === d), (r) => r.chipSeconds)) {
      divisionPlace.set(bib, rank)
    }
  }

  const stories = runners.map((r): RunnerStory => {
    const finished = r.chipSeconds != null
    const place = finished
      ? { overall: overall.get(r.bib)!, gender: genderPlace.get(r.bib)!, division: divisionPlace.get(r.bib)! }
      : null
    const ranks: (number | null)[] = CHECKPOINTS.map(() => null)
    if (finished) STORY_INDICES.forEach((i, k) => (ranks[i] = storyRanks[k]!.get(r.bib) ?? null))
    return {
      ...r,
      finished,
      place,
      totals: {
        finishers: finishers.length,
        gender: genderTotals.get(r.gender) ?? 0,
        division: divisionTotals.get(r.division) ?? 0,
      },
      ranks,
      beatPercent: place ? ((finishers.length - place.overall) / finishers.length) * 100 : null,
      persona: finished ? classifyPersona({ splits: r.splits, ranks, finishers: finishers.length }) : null,
      biggestMove: findBiggestMove(ranks),
      furthest: finished ? null : findFurthest(r.splits),
    }
  })

  const sorted = [...finishers].sort((a, b) => a.chipSeconds! - b.chipSeconds!)
  const personaCounts: FieldData['personaCounts'] = {}
  for (const s of stories) if (s.persona) personaCounts[s.persona] = (personaCounts[s.persona] ?? 0) + 1
  const field: FieldData = {
    year,
    times: sorted.map((r) => r.chipSeconds!),
    genders: sorted.map((r) => r.gender).join(''),
    personaCounts,
  }
  return { stories, field }
}
