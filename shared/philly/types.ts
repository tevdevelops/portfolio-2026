import type { PersonaId } from './persona.ts'

export type Gender = 'M' | 'F' | 'X'

/** One row of the results table, cleaned up. Times are seconds; null means no time recorded. */
export interface RawRunner {
  bib: number
  firstName: string
  lastName: string
  city: string
  state: string
  age: number | null
  gender: Gender
  division: string
  chipSeconds: number | null
  gunSeconds: number | null
  /** Elapsed seconds at each entry of CHECKPOINTS. */
  splits: (number | null)[]
}

export interface BiggestMove {
  /** Indices into CHECKPOINTS. */
  from: number
  to: number
  /** Places gained; always positive (no gain means no BiggestMove). */
  passed: number
}

export interface Furthest {
  /** Index into CHECKPOINTS. */
  index: number
  seconds: number
}

/** Everything the story needs for one runner, computed against the whole field. */
export interface RunnerStory extends RawRunner {
  finished: boolean
  place: { overall: number; gender: number; division: number } | null
  totals: { finishers: number; gender: number; division: number }
  /** Rank among everyone with a time at each checkpoint. */
  ranks: (number | null)[]
  /** Share of finishers this runner finished ahead of, 0–100. */
  beatPercent: number | null
  persona: PersonaId | null
  biggestMove: BiggestMove | null
  /** Last checkpoint reached; set for DNFs. */
  furthest: Furthest | null
}

/** Anonymous whole-field data for the dot field, served publicly. */
export interface FieldData {
  year: number
  /** Chip times of every finisher, ascending. */
  times: number[]
  /** Gender for each entry of `times`. */
  genders: string
  /** How many finishers got each persona. */
  personaCounts: Partial<Record<PersonaId, number>>
}

/**
 * What the API sends to the browser: the race, not the person. Last name, age, city and
 * state stay on the server; a compared runner's first name is blank too.
 */
export type PublicStory = Omit<RunnerStory, 'lastName' | 'city' | 'state' | 'age'>
