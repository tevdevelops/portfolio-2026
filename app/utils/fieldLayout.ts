export interface FieldLayout {
  /** Dot diameter in px. */
  size: number
  xs: Float32Array
  ys: Float32Array
  /** x for any finish time, on the same scale as the dots. */
  xFor: (seconds: number) => number
  min: number
  max: number
}

/**
 * Stacks every finisher into a dot histogram: time runs left to right, and dots pile
 * up from the bottom of the box. Picks the largest dot that keeps the tallest stack
 * inside `height`. `times` must be sorted ascending.
 */
export function layoutField(times: number[], width: number, height: number): FieldLayout {
  const min = times[0] ?? 0
  const max = times[times.length - 1] ?? 1
  const span = Math.max(1, max - min)

  let size = 6
  let bins = 1
  const binFor = (t: number) => Math.min(bins - 1, Math.floor(((t - min) / span) * bins))

  for (; size > 1; size -= 0.25) {
    bins = Math.max(1, Math.floor(width / size))
    const counts = new Uint32Array(bins)
    for (const t of times) counts[binFor(t)]!++
    let tallest = 0
    for (const c of counts) tallest = Math.max(tallest, c)
    if (tallest * size <= height) break
  }

  const xs = new Float32Array(times.length)
  const ys = new Float32Array(times.length)
  const stacked = new Uint32Array(bins)
  times.forEach((t, i) => {
    const b = binFor(t)
    xs[i] = b * size + size / 2
    ys[i] = height - (stacked[b]! + 0.5) * size
    stacked[b]!++
  })

  return { size, xs, ys, min, max, xFor: (t) => binFor(t) * size + size / 2 }
}

/** Index of the first finisher with this time (sorted ascending), or -1. */
export function indexOfTime(times: number[], seconds: number): number {
  let lo = 0
  let hi = times.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (times[mid]! < seconds) lo = mid + 1
    else hi = mid
  }
  return times[lo] === seconds ? lo : -1
}
