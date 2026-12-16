/** "4:48:41", "32:42" or "02:26:34" to seconds; anything else is null. */
export function parseClock(value: string | undefined | null): number | null {
  if (!value) return null
  const parts = value.trim().split(':')
  if (parts.length < 2 || parts.length > 3) return null
  if (!parts.every((p) => /^\d{1,2}$/.test(p))) return null
  const nums = parts.map(Number)
  const [h, m, s] = nums.length === 3 ? nums : [0, ...nums]
  if (m! >= 60 || s! >= 60) return null
  return h! * 3600 + m! * 60 + s!
}

/** Seconds to "4:48:41" (or "32:42" under an hour). */
export function formatClock(totalSeconds: number): string {
  const t = Math.round(totalSeconds)
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  const ss = String(s).padStart(2, '0')
  if (h === 0) return `${m}:${ss}`
  return `${h}:${String(m).padStart(2, '0')}:${ss}`
}

/** Seconds-per-mile to "10:33". */
export function formatPace(secondsPerMile: number): string {
  return formatClock(secondsPerMile)
}
