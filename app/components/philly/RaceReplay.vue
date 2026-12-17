<script setup lang="ts">
/**
 * Race replay: every finisher starts together on chip time and runs a straight course that
 * wraps into rows. Play, scrub the clock, change speed, or tap a dot to see that runner.
 */
import type { Application, Container as PixiContainer, Graphics as PixiGraphics, Particle as PixiParticle } from 'pixi.js'
import { MARATHON_MILES, STORY_INDICES, CHECKPOINTS } from '#shared/philly/checkpoints'
import { formatClock } from '#shared/philly/time'
import { fillStorySplits, milesAt } from '#shared/philly/toys'
import type { PublicStory } from '#shared/philly/types'
import { STORY_PAUSED } from '~/composables/useStoryPlayer'

const props = defineProps<{
  story: PublicStory
  /** As a story card: run the race so the runner crosses the line this many seconds in, then stop there. */
  autoRun?: number
}>()

// In the story, the replay freezes with the story until the viewer touches it; after that it's theirs.
const storyPaused = inject(STORY_PAUSED, ref(false))
const taken = ref(false)

const host = ref<HTMLElement | null>(null)
const motion = useLabMotion()
const ready = ref(false)
const playing = ref(false)
const t = ref(0)
const maxT = ref(8 * 3600)
/** Race seconds per real second. */
const SPEEDS = [60, 300, 900]
const speed = ref(300)
const readout = reactive({ mile: 0, rank: 0, finished: 0, total: 0 })
const picked = ref<{ x: number; y: number; finish: number; mile: number } | null>(null)

const storyMiles = STORY_INDICES.map((i) => CHECKPOINTS[i]!.miles)
const mySplits = computed(() => fillStorySplits(props.story.splits, props.story.chipSeconds ?? 0))
const myMileAt = (time: number) => milesAt(mySplits.value, 0, storyMiles, time)

let app: Application | null = null
let disposed = false
let draw: (() => void) | null = null
let pickAt: ((x: number, y: number) => void) | null = null
let layout: (() => void) | null = null
/** Where the auto-run stops: the runner's finish. Cleared once the viewer takes over. */
let stopAt: number | null = null

onMounted(async () => {
  const el = host.value
  if (!el) return
  const [{ Application, Container, Graphics, Particle, ParticleContainer, Text }, data] = await Promise.all([import('pixi.js'), loadReplayData()])
  if (disposed) return
  const pixi = new Application()
  await pixi.init({ width: el.clientWidth, height: el.clientHeight, backgroundAlpha: 0, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true })
  if (disposed) {
    pixi.destroy(true)
    return
  }
  app = pixi
  el.appendChild(pixi.canvas)

  const { miles, stride, splits } = data
  const n = splits.length / stride
  readout.total = n
  let last = 0
  for (let i = 0; i < n; i++) last = Math.max(last, splits[i * stride + stride - 1]!)
  maxT.value = Math.ceil(last / 60) * 60

  const pad = 16
  let W = 0
  let H = 0
  let rows = 2
  let rowLen = MARATHON_MILES / rows
  let band = 0
  const lanes = new Float32Array(n)
  for (let i = 0; i < n; i++) lanes[i] = Math.random()

  const place = (m: number, lane: number) => {
    const row = Math.min(rows - 1, Math.floor(m / rowLen))
    return {
      x: pad + ((m - row * rowLen) / rowLen) * (W - pad * 2),
      y: row * band + 22 + lane * (band - 40),
    }
  }

  // Course: a track per row with mile markers, rebuilt whenever the stage changes size
  // (in the story it mounts while the card is still settling, so the first size isn't final).
  const course = new Container()
  pixi.stage.addChild(course)
  layout = () => {
    if (el.clientWidth === W && el.clientHeight === H) return
    W = el.clientWidth
    H = el.clientHeight
    pixi.renderer.resize(W, H)
    rows = W < 640 ? 3 : 2
    rowLen = MARATHON_MILES / rows
    band = H / rows
    for (const child of course.removeChildren()) child.destroy()
    const track = new Graphics()
    for (let r = 0; r < rows; r++) {
      const y = r * band + band - 12
      track.moveTo(pad, y).lineTo(W - pad, y).stroke({ width: 1, color: 0xf6f0e4, alpha: 0.25 })
    }
    course.addChild(track)
    for (let mi = 0; mi <= 26; mi += rows === 3 ? 3 : 2) {
      const p = place(Math.min(mi, MARATHON_MILES - 0.001), 0)
      const label = new Text({ text: String(mi), style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 10, fill: 0xf6f0e4 } })
      label.alpha = 0.5
      label.position.set(p.x - 3, Math.floor(mi / rowLen) * band + band - 10)
      course.addChild(label)
    }
    draw?.()
  }
  layout()

  const tex = pixi.renderer.generateTexture(new Graphics().circle(0, 0, 8).fill(0xffffff))
  const field = new ParticleContainer({ dynamicProperties: { position: true, color: true } })
  const parts: PixiParticle[] = []
  for (let i = 0; i < n; i++) {
    const p = new Particle({ texture: tex, x: pad, y: 0, scaleX: 0.16, scaleY: 0.16, anchorX: 0.5, anchorY: 0.5, tint: 0xf6f0e4, alpha: 0.35 })
    parts.push(p)
    field.addParticle(p)
  }
  pixi.stage.addChild(field)

  const me: PixiContainer = new Container()
  const ring: PixiGraphics = new Graphics().circle(0, 0, 11).stroke({ width: 2, color: 0xff5a1f })
  me.addChild(ring, new Graphics().circle(0, 0, 5).fill(0xff5a1f))
  pixi.stage.addChild(me)
  const pickRing = new Graphics().circle(0, 0, 8).stroke({ width: 2, color: 0x1d3bff })
  pickRing.visible = false
  pixi.stage.addChild(pickRing)
  let pickedIndex = -1

  const mileOf = new Float32Array(n)
  draw = () => {
    const time = t.value
    const myMile = myMileAt(time)
    const myChip = props.story.chipSeconds ?? Infinity
    const iFinished = myMile >= MARATHON_MILES
    let ahead = 0
    let done = 0
    for (let i = 0; i < n; i++) {
      const m = milesAt(splits, i * stride, miles, time)
      mileOf[i] = m
      const finished = m >= MARATHON_MILES
      if (finished) done++
      // Once you're done, rank is by finish time; on the road, by distance covered.
      if (iFinished ? splits[i * stride + stride - 1]! < myChip : m > myMile || finished) ahead++
      const pos = place(Math.min(m, MARATHON_MILES - 0.001), lanes[i]!)
      const p = parts[i]!
      p.x = pos.x
      p.y = pos.y
      p.alpha = finished ? 0.08 : 0.35
    }
    const mp = place(Math.min(myMile, MARATHON_MILES - 0.001), 0.5)
    me.position.set(mp.x, mp.y)
    if (pickedIndex >= 0) {
      const pp = parts[pickedIndex]!
      pickRing.position.set(pp.x, pp.y)
      picked.value = { x: pp.x, y: pp.y, finish: splits[pickedIndex * stride + stride - 1]!, mile: mileOf[pickedIndex]! }
    }
    readout.mile = myMile
    readout.rank = ahead + 1
    readout.finished = done
  }

  pickAt = (x, y) => {
    let best = -1
    let bestD = 14 * 14
    for (let i = 0; i < n; i++) {
      const p = parts[i]!
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < bestD) {
        bestD = d
        best = i
      }
    }
    pickedIndex = best
    pickRing.visible = best >= 0
    if (best < 0) picked.value = null
    draw?.()
  }

  pixi.ticker.add(() => {
    ring.scale.set(1 + 0.25 * Math.sin(performance.now() / 250))
  })

  ready.value = true
  // Reduced motion starts paused on the runner's finish; otherwise the gun goes off.
  t.value = motion.value ? 0 : (props.story.chipSeconds ?? 0)
  draw()
  playing.value = motion.value
  if (motion.value && props.autoRun && props.story.chipSeconds) {
    speed.value = props.story.chipSeconds / props.autoRun
    stopAt = props.story.chipSeconds
  }
})

function takeOver(e: Event) {
  if (taken.value || !(e.target instanceof Element) || !e.target.closest('button, input, [data-no-tap]')) return
  taken.value = true
  if (stopAt !== null) {
    stopAt = null
    speed.value = 300
  }
}

watch(t, () => draw?.())
useResizeObserver(host, () => layout?.())

useRafFn(({ delta }) => {
  if (!playing.value || !ready.value || (!taken.value && storyPaused.value)) return
  const end = stopAt ?? maxT.value
  t.value = Math.min(end, t.value + (delta / 1000) * speed.value)
  if (t.value >= end) {
    playing.value = false
    if (stopAt !== null) {
      stopAt = null
      speed.value = 300
    }
  }
})

function onPointer(e: PointerEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  pickAt?.(e.clientX - rect.left, e.clientY - rect.top)
}

function jumpToMyFinish() {
  playing.value = false
  t.value = props.story.chipSeconds ?? t.value
}

onBeforeUnmount(() => {
  disposed = true
  app?.destroy(true, { children: true, texture: true })
})
</script>

<template>
  <div class="rt" :class="{ 'rt-card': autoRun }" @pointerdown.capture="takeOver" @focusin="takeOver">
    <div class="rt-head">
      <p class="pw-label">Race replay · everyone starts together</p>
      <dl class="rt-readout">
        <div><dt>Race clock</dt><dd class="pw-num">{{ formatClock(t) }}</dd></div>
        <div><dt>You</dt><dd class="pw-num">mile {{ readout.mile.toFixed(1) }}</dd></div>
        <div><dt>On the road</dt><dd class="pw-num">#{{ fmt(readout.rank) }}</dd></div>
        <div><dt>Finished</dt><dd class="pw-num">{{ fmt(readout.finished) }}</dd></div>
      </dl>
    </div>

    <div ref="host" class="rt-stage" data-no-tap @pointerup="onPointer">
      <p v-if="!ready" class="pw-label rt-loading">Loading {{ fmt(story.totals.finishers) }} runners…</p>
      <div v-if="picked" class="rt-tip" :style="{ left: `${picked.x}px`, top: `${picked.y}px` }">
        Mile {{ picked.mile.toFixed(1) }} · finished in {{ formatClock(picked.finish) }}
      </div>
    </div>

    <div class="rt-controls" data-no-tap>
      <button type="button" class="pw-btn pw-btn-solid rt-play" :aria-label="playing ? 'Pause replay' : 'Play replay'" @click="playing = !playing">
        <Icon :name="playing ? 'lucide:pause' : 'lucide:play'" />
      </button>
      <input
        v-model.number="t"
        class="rt-scrub"
        type="range"
        min="0"
        :max="maxT"
        step="10"
        aria-label="Race clock"
        @pointerdown="playing = false"
      >
      <div class="rt-speeds" role="group" aria-label="Speed">
        <button
          v-for="s in SPEEDS"
          :key="s"
          type="button"
          class="rt-chip"
          :aria-pressed="speed === s"
          @click="speed = s"
        >
          ×{{ s }}
        </button>
      </div>
      <button type="button" class="pw-btn rt-jump" @click="jumpToMyFinish">My finish</button>
    </div>
  </div>
</template>

<style scoped>
.rt {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 420px;
  padding: 16px 16px 24px;
  background: var(--pw-ink);
  color: var(--pw-cream);
}
/* As a story card: fills the slide, with room for the story's bars and hint. */
.rt-card {
  min-height: 0;
  padding: 0;
  background: transparent;
}
.rt-readout {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin: 8px 0 0;
}
.rt-readout dt {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.6;
}
.rt-readout dd {
  margin: 2px 0 0;
  font-family: var(--pw-display);
  font-weight: 800;
  font-size: clamp(16px, 4vw, 28px);
}
.rt-stage {
  position: relative;
  flex: 1;
  min-height: 220px;
  cursor: crosshair;
  touch-action: none;
}
/* Out of flow, so the canvas never props the stage open when it should shrink. */
.rt-stage :deep(canvas) {
  position: absolute;
  inset: 0;
  display: block;
}
.rt-loading {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  opacity: 0.6;
}
.rt-tip {
  position: absolute;
  z-index: 2;
  transform: translate(-50%, calc(-100% - 14px));
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--pw-cream);
  color: var(--pw-ink);
  font-family: var(--font-mono);
  font-size: 11px;
  white-space: nowrap;
  pointer-events: none;
}
.rt-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.rt-play {
  width: 48px;
  padding: 0;
  background: var(--pw-orange);
  border-color: var(--pw-orange);
  color: var(--pw-ink);
}
.rt-scrub {
  flex: 1 1 160px;
  accent-color: var(--pw-orange);
}
.rt-speeds {
  display: flex;
  gap: 4px;
}
.rt-chip {
  min-height: 36px;
  padding: 0 10px;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-family: var(--font-mono);
  font-size: 11px;
  cursor: pointer;
}
.rt-chip[aria-pressed='true'] {
  background: var(--pw-cream);
  color: var(--pw-ink);
}
.rt-jump {
  min-height: 36px;
  font-size: 11px;
  color: var(--pw-cream);
}
</style>
