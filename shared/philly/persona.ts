import { CHECKPOINTS, checkpointIndex, STORY_INDICES } from './checkpoints.ts'

export type PersonaId =
  | 'hit-the-wall'
  | 'late-surger'
  | 'steady-climber'
  | 'closer'
  | 'metronome'
  | 'went-out-hot'

export const PERSONAS: Record<PersonaId, { name: string; line: string }> = {
  'hit-the-wall': {
    name: 'Hit The Wall',
    line: 'The back half fought back, and you finished anyway.',
  },
  'late-surger': {
    name: 'Late Surger',
    line: 'Saved something for the end and spent all of it.',
  },
  'steady-climber': {
    name: 'Steady Climber',
    line: 'Every single checkpoint, you moved up.',
  },
  closer: {
    name: 'The Closer',
    line: 'Negative split. Faster home than out.',
  },
  metronome: {
    name: 'The Metronome',
    line: 'Two halves, one pace. Unreasonably even.',
  },
  'went-out-hot': {
    name: 'Went Out Hot',
    line: 'Fast start, honest finish.',
  },
}

/**
 * Thresholds, tuned against the 2026 field. Halves are compared as
 * (second half − first half) / first half.
 */
export const THRESHOLDS = {
  wallFade: 0.15,
  wallSegmentFade: 0.35,
  wallFromKey: '30k',
  surgeFromKey: '35k',
  surgeShareOfField: 0.04,
  closer: -0.01,
  metronome: 0.03,
} as const

interface PersonaInput {
  splits: (number | null)[]
  ranks: (number | null)[]
  finishers: number
}

/** Second-half fade as a fraction of the first half; negative means a negative split. */
export function halfFade(splits: (number | null)[]): number | null {
  const half = splits[checkpointIndex('half')]
  const finish = splits[checkpointIndex('finish')]
  if (half == null || finish == null || half <= 0 || finish <= half) return null
  return (finish - 2 * half) / half
}

/** Worst slowdown of any story segment starting at or after `fromKey`, vs first-half pace. */
function worstLateSegmentFade(splits: (number | null)[]): number | null {
  const halfIdx = checkpointIndex('half')
  const half = splits[halfIdx]
  if (half == null) return null
  const firstHalfPace = half / CHECKPOINTS[halfIdx]!.miles
  const from = checkpointIndex(THRESHOLDS.wallFromKey)
  const story = STORY_INDICES.filter((i) => i >= from)
  let worst: number | null = null
  for (let k = 1; k < story.length; k++) {
    const a = story[k - 1]!
    const b = story[k]!
    const ta = splits[a]
    const tb = splits[b]
    if (ta == null || tb == null) continue
    const pace = (tb - ta) / (CHECKPOINTS[b]!.miles - CHECKPOINTS[a]!.miles)
    const fade = pace / firstHalfPace - 1
    if (worst == null || fade > worst) worst = fade
  }
  return worst
}

function isSteadyClimber(ranks: (number | null)[]): boolean {
  const story = STORY_INDICES.map((i) => ranks[i])
  if (story.some((r) => r == null)) return false
  return story.every((r, k) => k === 0 || r! < story[k - 1]!)
}

/** First matching persona wins, rarest and most dramatic first. Null when the runner has no half or finish time. */
export function classifyPersona({ splits, ranks, finishers }: PersonaInput): PersonaId | null {
  const fade = halfFade(splits)
  if (fade == null) return null

  const lateFade = worstLateSegmentFade(splits)
  if (fade > THRESHOLDS.wallFade || (lateFade != null && lateFade > THRESHOLDS.wallSegmentFade)) {
    return 'hit-the-wall'
  }

  const surgeFrom = ranks[checkpointIndex(THRESHOLDS.surgeFromKey)]
  const finishRank = ranks[checkpointIndex('finish')]
  if (surgeFrom != null && finishRank != null && surgeFrom - finishRank >= finishers * THRESHOLDS.surgeShareOfField) {
    return 'late-surger'
  }

  if (isSteadyClimber(ranks)) return 'steady-climber'
  if (fade < THRESHOLDS.closer) return 'closer'
  if (fade <= THRESHOLDS.metronome) return 'metronome'
  return 'went-out-hot'
}
