<script setup lang="ts">
/**
 * Lab card preview for Philly Wrapped: a sample of the real finish times falls into the
 * field histogram, Tevin's spot pulses, and the loop starts over. Plain Canvas 2D so a
 * thumbnail stays cheap. Loads the field file only once visible, pauses when off-screen,
 * and holds the settled frame for reduced motion or when `animate` is false.
 */
import type { FieldData } from '#shared/philly/types'

const props = withDefaults(defineProps<{ animate?: boolean }>(), { animate: true })

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const motion = useLabMotion()
const visible = ref(false)
const times = ref<number[] | null>(null)

/** Dots in the preview; enough to read as the field without drawing all 16k. */
const SAMPLE = 1200
const FALL = 2.4
const STAGGER = 1.4
const HOLD = 2.6
const LOOP = FALL + STAGGER + HOLD

let fieldPromise: Promise<FieldData> | null = null

useIntersectionObserver(
  root,
  ([entry]) => {
    visible.value = !!entry?.isIntersecting
    if (visible.value && !fieldPromise) {
      fieldPromise = $fetch<FieldData>('/lab-assets/philly-wrapped/field-2026.json')
      fieldPromise
        .then((f) => {
          const step = f.times.length / SAMPLE
          times.value = Array.from({ length: SAMPLE }, (_, i) => f.times[Math.floor(i * step)]!)
        })
        .catch(() => (fieldPromise = null))
    }
  },
  { rootMargin: '200px' },
)

interface Scene {
  w: number
  h: number
  dpr: number
  size: number
  xs: Float32Array
  ys: Float32Array
  starts: Float32Array
  me: { x: number; y: number }
}
let scene: Scene | null = null

function build() {
  const el = canvas.value
  if (!el || !times.value) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = el.clientWidth
  const h = el.clientHeight
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  const layout = layoutField(times.value, w, h)
  // Starting heights are fixed per dot so every loop falls the same way.
  const starts = new Float32Array(SAMPLE)
  for (let i = 0; i < SAMPLE; i++) starts[i] = -h * (0.1 + ((i * 7919) % 997) / 997)
  // Tevin's marker sits just above the top of his column.
  const x = layout.xFor(MY_CHIP_SECONDS)
  let top = h
  for (let i = 0; i < SAMPLE; i++) if (Math.abs(layout.xs[i]! - x) < 0.5) top = Math.min(top, layout.ys[i]!)
  scene = { w, h, dpr, size: layout.size, xs: layout.xs, ys: layout.ys, starts, me: { x, y: top - layout.size * 2.5 } }
}

const easeOut = (k: number) => 1 - (1 - k) ** 3

/** Draws the scene at `t` seconds into the loop. */
function draw(t: number) {
  const el = canvas.value
  const s = scene
  const ctx = el?.getContext('2d')
  if (!ctx || !s) return
  ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
  ctx.clearRect(0, 0, s.w, s.h)

  const fade = t > LOOP - 0.5 ? (LOOP - t) / 0.5 : 1
  ctx.globalAlpha = 0.85 * fade
  ctx.fillStyle = '#101010'
  const r = (s.size * 0.9) / 2
  for (let i = 0; i < SAMPLE; i++) {
    const k = easeOut(Math.min(1, Math.max(0, (t - (i / SAMPLE) * STAGGER) / FALL)))
    const y = s.starts[i]! + (s.ys[i]! - s.starts[i]!) * k
    ctx.beginPath()
    ctx.arc(s.xs[i]!, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Tevin's dot appears once the field has landed, with a slow pulse.
  const landed = FALL + STAGGER
  if (t >= landed) {
    const pop = Math.min(1, (t - landed) / 0.3) * fade
    const pulse = 1 + 0.35 * Math.sin((t - landed) * 5)
    ctx.globalAlpha = pop
    ctx.fillStyle = '#f6f0e4'
    ctx.strokeStyle = '#101010'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(s.me.x, s.me.y, 5 * pulse, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

const playing = computed(() => props.animate && motion.value && visible.value && !!times.value)
let clock = 0
const { pause, resume } = useRafFn(
  ({ delta }) => {
    clock = (clock + delta / 1000) % LOOP
    draw(clock)
  },
  { immediate: false },
)
watch(playing, (on) => (on ? resume() : pause()))

/** The still frame: everything landed, marker showing. */
const settle = () => draw(FALL + STAGGER + 0.6)

watch(times, () => {
  build()
  if (!playing.value) settle()
})
useResizeObserver(canvas, () => {
  build()
  if (!playing.value) settle()
})
</script>

<template>
  <div ref="root" class="pwp" aria-hidden="true">
    <p class="pwp-label">Philadelphia Marathon · 2026</p>
    <p class="pwp-title">Philly<br>Wrapped ’26</p>
    <canvas ref="canvas" class="pwp-canvas" />
  </div>
</template>

<style scoped>
.pwp {
  position: relative;
  overflow: hidden;
  background: #ff5a1f;
  color: #101010;
}
.pwp-label {
  position: absolute;
  z-index: 1;
  top: 6%;
  left: 5%;
  margin: 0;
  font-family: var(--font-mono);
  font-size: clamp(9px, 1.4cqi, 12px);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
.pwp-title {
  position: absolute;
  z-index: 1;
  top: 12%;
  left: 5%;
  margin: 0;
  font-family: 'Anybody', var(--font-sans);
  font-size: clamp(14px, 7.5cqi, 72px);
  font-weight: 900;
  font-variation-settings: 'wdth' 120;
  line-height: 0.88;
  letter-spacing: -0.02em;
  text-transform: uppercase;
}
.pwp-canvas {
  position: absolute;
  left: 5%;
  right: 5%;
  bottom: 6%;
  width: 90%;
  height: 52%;
}
/* Thumbnail size (the home page row): title only, no kicker. */
@container (max-width: 320px) {
  .pwp-label {
    display: none;
  }
  .pwp-title {
    top: 8%;
    font-size: 11cqi;
  }
}
</style>
