import type { PublicStory, RunnerStory } from './types.ts'

/**
 * Builds the API response from an allowlist, so a field added to the dataset later is
 * never sent by accident. `withName` is false when the runner is only being compared
 * against, since the page never shows their name.
 */
export function toPublicStory(s: RunnerStory, { withName }: { withName: boolean }): PublicStory {
  return {
    bib: s.bib,
    firstName: withName ? s.firstName : '',
    gender: s.gender,
    division: s.division,
    chipSeconds: s.chipSeconds,
    gunSeconds: s.gunSeconds,
    splits: s.splits,
    finished: s.finished,
    place: s.place,
    totals: s.totals,
    ranks: s.ranks,
    beatPercent: s.beatPercent,
    persona: s.persona,
    biggestMove: s.biggestMove,
    furthest: s.furthest,
  }
}
