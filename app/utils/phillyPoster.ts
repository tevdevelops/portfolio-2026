/**
 * The share poster: the Race replay frozen the moment the runner crossed the line (or stopped,
 * for a DNF). The whole field streams along a course that snakes down the frame, and the runner
 * glows orange. Drawn as a PNG at three social sizes, or recorded as a short clip from the gun.
 */
import { CHECKPOINTS, MARATHON_MILES, STORY_INDICES } from '#shared/philly/checkpoints'
import { crossingCounts } from '#shared/philly/share'
import { formatClock } from '#shared/philly/time'
import { fillStorySplits, milesAt, type ReplayData } from '#shared/philly/toys'
import type { PublicStory } from '#shared/philly/types'

export type PosterFormat = 'story' | 'post' | 'square'
export const POSTER_SIZES: Record<PosterFormat, { w: number; h: number }> = {
  story: { w: 1080, h: 1920 },
  post: { w: 1080, h: 1350 },
  square: { w: 1080, h: 1080 },
}

const ORANGE = '#ff5a1f'
const CREAM = '#f6f0e4'
const BG = '#0b0b0d'
const MARGIN = 64
/** Instagram covers the top and bottom of a story with its own UI; keep text out of there. */
const STORY_SAFE = { top: 210, bottom: 230 }
const STORY_MILES = STORY_INDICES.map((i) => CHECKPOINTS[i]!.miles)
/** Each runner's tail shows where they were this many race-seconds earlier. */
const TAIL_SECONDS = 75

type Ctx = CanvasRenderingContext2D & { fontStretch?: string }

function setFont(ctx: Ctx, weight: number, size: number, stretch = 'normal', family = 'Anybody') {
  ctx.font = `${weight} ${size}px ${family}, sans-serif`
  if ('fontStretch' in ctx) ctx.fontStretch = stretch
}
const mono = (ctx: Ctx, size: number) => setFont(ctx, 500, size, 'normal', '"JetBrains Mono"')

/** Largest size up to `max` at which `text` fits in `width`. */
function fitSize(ctx: Ctx, text: string, width: number, max: number, weight: number, stretch = 'normal') {
  setFont(ctx, weight, max, stretch)
  const measured = ctx.measureText(text).width
  return measured > width ? Math.floor((max * width) / measured) : max
}

/** Story-checkpoint times for the runner: filled for finishers, cut at the last mat for DNFs. */
function runnerSplits(story: PublicStory): (number | null)[] {
  if (story.chipSeconds) return fillStorySplits(story.splits, story.chipSeconds)
  return STORY_INDICES.map((i) => story.splits[i] ?? null)
}

/** When the runner's race ends: the chip time, or the last mat a DNF crossed. */
const raceEnd = (story: PublicStory) => story.chipSeconds ?? story.furthest?.seconds ?? 0

function runnerMileAt(splits: (number | null)[], t: number) {
  let prevT = 0
  let prevM = 0
  for (let k = 0; k < splits.length; k++) {
    const st = splits[k]
    if (st == null) return prevM
    if (t < st) return prevM + ((Math.max(0, t) - prevT) / (st - prevT)) * (STORY_MILES[k]! - prevM)
    prevT = st
    prevM = STORY_MILES[k]!
  }
  return MARATHON_MILES
}

/** A fixed lane per runner (seeded), so every frame of a clip and every size agree. */
let laneCache: Float32Array | null = null
function lanes(n: number) {
  if (laneCache?.length === n) return laneCache
  laneCache = new Float32Array(n)
  let seed = 42
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647
    laneCache[i] = seed / 2147483647
  }
  return laneCache
}

function caption(story: PublicStory, replay: ReplayData): string[] {
  if (!story.chipSeconds) {
    const where = story.furthest ? CHECKPOINTS[story.furthest.index]?.label : null
    return [`${fmt(replay.splits.length / replay.stride)} finished.`, `You made it to ${where ?? 'the start'}.`]
  }
  const { home, out } = crossingCounts(replay, story.chipSeconds)
  return [`When you crossed, ${fmt(home)} were home`, `and ${fmt(out)} were still out there.`]
}

interface Frame {
  ctx: Ctx
  w: number
  h: number
  story: PublicStory
  url: string
  replay: ReplayData
  /** Race clock in seconds; leave out for the finished poster. */
  t?: number
}

function drawFrame({ ctx, w, h, story, url, replay, t }: Frame) {
  const tall = h > 1500
  const end = raceEnd(story)
  const time = t ?? end
  const x0 = MARGIN + 20
  const x1 = w - MARGIN - 20

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, w, h)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'

  // Header: race and bib, name, result.
  const name = (story.firstName || 'Runner').toUpperCase()
  const result = story.chipSeconds ? formatClock(story.chipSeconds) : `DNF · ${CHECKPOINTS[story.furthest?.index ?? 0]?.label ?? ''}`
  let y = tall ? STORY_SAFE.top : MARGIN
  ctx.fillStyle = CREAM
  ctx.globalAlpha = 0.6
  mono(ctx, 26)
  ctx.fillText(`PHILLY WRAPPED ’26 · BIB ${story.bib}`, MARGIN, y)
  ctx.globalAlpha = 1
  const nameSize = fitSize(ctx, name, w - MARGIN * 2, tall ? 150 : 104, 900, 'condensed')
  y += nameSize * 0.95
  ctx.fillText(name, MARGIN, y)
  ctx.fillStyle = ORANGE
  const resultSize = fitSize(ctx, result, w - MARGIN * 2, tall ? 150 : 104, 900)
  setFont(ctx, 900, resultSize)
  y += resultSize * 0.95
  ctx.fillText(result, MARGIN, y)
  const top = y + 40

  // Footer: the caption (or the running clock mid-clip) and the link.
  const base = h - (tall ? STORY_SAFE.bottom : MARGIN)
  const lines = time >= end ? caption(story, replay) : [`Race clock ${formatClock(time)}`]
  const lineH = tall ? 60 : 46
  ctx.fillStyle = CREAM
  ctx.globalAlpha = 0.55
  mono(ctx, 24)
  ctx.fillText(url.replace(/^https?:\/\/(www\.)?/, ''), MARGIN, base, w - MARGIN * 2)
  ctx.globalAlpha = 1
  setFont(ctx, 800, tall ? 52 : 40, 'semi-condensed')
  lines.forEach((line, i) => ctx.fillText(line.toUpperCase(), MARGIN, base - 50 - (lines.length - 1 - i) * lineH, w - MARGIN * 2))
  const bottom = base - 50 - lines.length * lineH - 20

  // The course snakes left-right-left in rows between header and footer.
  const rows = tall ? 7 : h > 1200 ? 5 : 4
  const band = (bottom - top) / rows
  const rowLen = MARATHON_MILES / rows
  const at = (mile: number, lane: number) => {
    const m = Math.min(mile, MARATHON_MILES - 0.0001)
    const row = Math.floor(m / rowLen)
    const f = (m - row * rowLen) / rowLen
    return { x: row % 2 ? x1 - f * (x1 - x0) : x0 + f * (x1 - x0), y: top + row * band + band * (0.12 + lane * 0.76), row }
  }

  ctx.strokeStyle = 'rgba(246,240,228,0.12)'
  ctx.lineWidth = 2
  for (let r = 0; r < rows; r++) {
    const ry = top + r * band + band / 2
    ctx.beginPath()
    ctx.moveTo(x0, ry)
    ctx.lineTo(x1, ry)
    if (r < rows - 1) ctx.arc(r % 2 ? x0 : x1, ry + band / 2, band / 2, -Math.PI / 2, Math.PI / 2, r % 2 === 1)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(246,240,228,0.35)'
  mono(ctx, 18)
  for (let mi = 2; mi <= 26; mi += 2) {
    const p = at(mi, 1)
    ctx.fillText(String(mi), p.x - 8, p.y + 26)
  }

  // The field: a dot per runner still out there, with a short tail; finishers pool at the line.
  const { splits, stride, miles } = replay
  const n = splits.length / stride
  const lane = lanes(n)
  const heads: number[] = []
  let home = 0
  ctx.globalCompositeOperation = 'lighter'
  ctx.strokeStyle = 'rgba(110,140,255,0.22)'
  ctx.lineWidth = 2
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const mi = milesAt(splits, i * stride, miles, time)
    if (mi >= MARATHON_MILES) {
      home++
      continue
    }
    if (mi <= 0) continue
    const a = at(milesAt(splits, i * stride, miles, time - TAIL_SECONDS), lane[i]!)
    const b = at(mi, lane[i]!)
    if (a.row === b.row) {
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
    }
    heads.push(b.x, b.y)
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(246,240,228,0.55)'
  for (let k = 0; k < heads.length; k += 2) ctx.fillRect(heads[k]! - 1.5, heads[k + 1]! - 1.5, 3, 3)
  const line = at(MARATHON_MILES, 0.5)
  const pool = ctx.createRadialGradient(line.x, line.y, 0, line.x, line.y, band)
  pool.addColorStop(0, `rgba(246,240,228,${Math.min(0.5, home / n)})`)
  pool.addColorStop(1, 'rgba(246,240,228,0)')
  ctx.fillStyle = pool
  ctx.fillRect(line.x - band, line.y - band, band * 2, band * 2)
  ctx.globalCompositeOperation = 'source-over'

  // The runner.
  const me = at(runnerMileAt(runnerSplits(story), time), 0.5)
  const glow = ctx.createRadialGradient(me.x, me.y, 0, me.x, me.y, 72)
  glow.addColorStop(0, 'rgba(255,90,31,0.9)')
  glow.addColorStop(0.25, 'rgba(255,90,31,0.35)')
  glow.addColorStop(1, 'rgba(255,90,31,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(me.x, me.y, 72, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = ORANGE
  ctx.beginPath()
  ctx.arc(me.x, me.y, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = CREAM
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(me.x, me.y, 22, 0, Math.PI * 2)
  ctx.stroke()
}

async function setup(format: PosterFormat) {
  const [replay] = await Promise.all([
    loadReplayData(),
    Promise.all([document.fonts.load('900 100px Anybody'), document.fonts.load('500 40px "JetBrains Mono"')]).catch(() => {}),
  ])
  const { w, h } = POSTER_SIZES[format]
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return { replay, canvas, ctx: canvas.getContext('2d') as Ctx, w, h }
}

/** Draws the finished poster as a PNG. */
export async function renderPoster(story: PublicStory, url: string, format: PosterFormat): Promise<Blob> {
  const { replay, canvas, ctx, w, h } = await setup(format)
  drawFrame({ ctx, w, h, story, url, replay })
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not render image'))), 'image/png'),
  )
}

const VIDEO_TYPES = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']

/** The container this browser can record, or null when it can't record canvas video. */
export function posterVideoType(): string | null {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null
  return VIDEO_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null
}

/** Real-time milliseconds of racing, then of holding on the finished poster. */
const CLIP = { run: 7000, hold: 2500 }

/**
 * Records the poster as a clip: the gun goes, the field streams out, and it settles on the
 * runner's finish. MediaRecorder captures in real time, so this takes as long as the clip.
 */
export async function recordPosterVideo(
  story: PublicStory,
  url: string,
  format: PosterFormat,
  onProgress?: (done: number) => void,
): Promise<Blob> {
  const type = posterVideoType()
  if (!type) throw new Error('This browser can’t record video')
  const { replay, canvas, ctx, w, h } = await setup(format)
  const end = raceEnd(story)
  drawFrame({ ctx, w, h, story, url, replay, t: 0 })

  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 8_000_000 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const stopped = new Promise<Blob>((resolve) => (recorder.onstop = () => resolve(new Blob(chunks, { type: type.split(';')[0] }))))

  recorder.start()
  const start = performance.now()
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - start
      const f = Math.min(1, elapsed / CLIP.run)
      // Fast off the line, easing into the finish.
      drawFrame({ ctx, w, h, story, url, replay, t: f < 1 ? (1 - (1 - f) ** 2.2) * end : undefined })
      onProgress?.(Math.min(1, elapsed / (CLIP.run + CLIP.hold)))
      if (elapsed < CLIP.run + CLIP.hold) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
  recorder.stop()
  return stopped
}
