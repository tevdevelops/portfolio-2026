import { PERSONAS } from '#shared/philly/persona'
import { formatClock } from '#shared/philly/time'
import type { RunnerStory } from '#shared/philly/types'

const W = 1080
const H = 1920
const ORANGE = '#ff5a1f'
const COBALT = '#1d3bff'
const CREAM = '#f6f0e4'
const INK = '#101010'

type StretchCtx = CanvasRenderingContext2D & { fontStretch?: string }

function setFont(ctx: StretchCtx, weight: number, size: number, stretch: string, family = 'Anybody') {
  ctx.font = `${weight} ${size}px ${family}, sans-serif`
  if ('fontStretch' in ctx) ctx.fontStretch = stretch
}

/** Draws the story-sized share image (1080×1920) for a finisher. */
export async function renderPoster(story: RunnerStory, url: string): Promise<Blob> {
  await Promise.all([
    document.fonts.load('900 100px Anybody'),
    document.fonts.load('500 40px "JetBrains Mono"'),
  ]).catch(() => {})

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as StretchCtx

  ctx.fillStyle = ORANGE
  ctx.fillRect(0, 0, W, H)

  // Big 26.2 watermark.
  ctx.save()
  ctx.globalAlpha = 0.2
  ctx.fillStyle = CREAM
  setFont(ctx, 900, 400, 'normal')
  ctx.textAlign = 'right'
  ctx.fillText('26.2', W + 20, H - 140)
  ctx.textAlign = 'left'
  ctx.restore()

  const left = 80
  ctx.fillStyle = INK
  ctx.textBaseline = 'alphabetic'

  setFont(ctx, 500, 34, 'normal', '"JetBrains Mono"')
  ctx.fillText('PHILLY WRAPPED ’26', left, 140)

  setFont(ctx, 900, 120, 'condensed')
  ctx.fillText((story.firstName || 'Runner').toUpperCase(), left, 300)

  setFont(ctx, 500, 34, 'normal', '"JetBrains Mono"')
  ctx.fillText('FINISH TIME', left, 420)
  ctx.fillStyle = COBALT
  setFont(ctx, 900, 230, 'normal')
  ctx.fillText(formatClock(story.chipSeconds ?? 0), left - 8, 620)

  const rows: [string, string][] = [
    ['BEAT', `${(story.beatPercent ?? 0).toFixed(1)}% of finishers`],
    ['OVERALL', `#${fmt(story.place?.overall ?? 0)} of ${fmt(story.totals.finishers)}`],
    [divisionLabel(story.division).toUpperCase(), `#${fmt(story.place?.division ?? 0)} of ${fmt(story.totals.division)}`],
  ]
  if (story.persona) rows.push(['PERSONALITY', PERSONAS[story.persona].name])
  if (story.biggestMove && story.biggestMove.passed > 0) {
    rows.push(['BIGGEST MOVE', `+${fmt(story.biggestMove.passed)}, ${checkpointLabel(story.biggestMove.from)}→${checkpointLabel(story.biggestMove.to)}`])
  }

  let y = 780
  for (const [label, value] of rows) {
    ctx.fillStyle = INK
    setFont(ctx, 500, 30, 'normal', '"JetBrains Mono"')
    ctx.fillText(label, left, y)
    setFont(ctx, 800, 72, 'semi-condensed')
    ctx.fillText(value.toUpperCase(), left, y + 80, W - left * 2)
    y += 180
  }

  ctx.fillStyle = INK
  setFont(ctx, 500, 30, 'normal', '"JetBrains Mono"')
  ctx.fillText(url.replace(/^https?:\/\/(www\.)?/, ''), left, H - 80, W - left * 2)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not render image'))), 'image/png'),
  )
}
