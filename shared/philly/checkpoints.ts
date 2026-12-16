/**
 * Timing points in the order MyChipTime publishes them for the 2026 Philadelphia Marathon.
 * `inStory` marks the ones the story talks about; 20.1M and "1 mile to go" sit too close
 * to their neighbours to read as separate moments.
 */
export const CHECKPOINTS = [
  { key: '5k', label: '5K', miles: 3.107, inStory: true },
  { key: '10k', label: '10K', miles: 6.214, inStory: true },
  { key: '15k', label: '15K', miles: 9.321, inStory: true },
  { key: '20k', label: '20K', miles: 12.427, inStory: true },
  { key: 'half', label: 'Half', miles: 13.109, inStory: true },
  { key: '25k', label: '25K', miles: 15.534, inStory: true },
  { key: '30k', label: '30K', miles: 18.641, inStory: true },
  { key: '20m', label: '20.1M', miles: 20.1, inStory: false },
  { key: '35k', label: '35K', miles: 21.748, inStory: true },
  { key: '40k', label: '40K', miles: 24.855, inStory: true },
  { key: '1m2go', label: '1 mile to go', miles: 25.219, inStory: false },
  { key: 'finish', label: 'Finish', miles: 26.219, inStory: true },
] as const

export type CheckpointKey = (typeof CHECKPOINTS)[number]['key']

export const MARATHON_MILES = 26.219

export function checkpointIndex(key: CheckpointKey): number {
  return CHECKPOINTS.findIndex((c) => c.key === key)
}

/** Indices into CHECKPOINTS used for story stats (pace line, biggest move). */
export const STORY_INDICES = CHECKPOINTS.flatMap((c, i) => (c.inStory ? [i] : []))
