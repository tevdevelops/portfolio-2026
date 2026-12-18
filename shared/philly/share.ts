import { CHECKPOINTS } from './checkpoints.ts'
import { formatClock } from './time.ts'
import type { ReplayData } from './toys.ts'
import type { PublicStory } from './types.ts'

export const SHARE_TARGETS = ['x', 'threads', 'bluesky', 'whatsapp', 'facebook', 'linkedin'] as const
export type ShareTarget = (typeof SHARE_TARGETS)[number]

/** Compose-window URL for a social network. Facebook and LinkedIn take only the link. */
export function shareIntentUrl(target: ShareTarget, { text, url }: { text: string; url: string }): string {
  const q = (params: Record<string, string>) => new URLSearchParams(params).toString()
  switch (target) {
    case 'x':
      return `https://x.com/intent/post?${q({ text, url })}`
    case 'threads':
      return `https://www.threads.net/intent/post?${q({ text: `${text} ${url}` })}`
    case 'bluesky':
      return `https://bsky.app/intent/compose?${q({ text: `${text} ${url}` })}`
    case 'whatsapp':
      return `https://wa.me/?${q({ text: `${text} ${url}` })}`
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?${q({ u: url })}`
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?${q({ url })}`
  }
}

/** The line that goes with a shared link. */
export function shareText(story: PublicStory): string {
  if (story.chipSeconds) {
    const beat = story.beatPercent != null ? ` and beat ${Math.round(story.beatPercent)}% of finishers` : ''
    return `I ran the Philly Marathon in ${formatClock(story.chipSeconds)}${beat}. My race, replayed:`
  }
  const where = story.furthest ? CHECKPOINTS[story.furthest.index]?.label : null
  return `I made it to ${where ?? 'the start line'} at the Philly Marathon. My race, replayed:`
}

/** How many replay finishers were home before `seconds`, and how many were still running. */
export function crossingCounts(replay: ReplayData, seconds: number): { home: number; out: number } {
  const n = replay.splits.length / replay.stride
  let home = 0
  for (let i = 0; i < n; i++) if (replay.splits[i * replay.stride + replay.stride - 1]! < seconds) home++
  return { home, out: Math.max(0, n - home - 1) }
}
