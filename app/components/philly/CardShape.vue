<script setup lang="ts">
import { checkpointIndex, MARATHON_MILES } from '#shared/philly/checkpoints'
import { formatPace } from '#shared/philly/time'
import type { PublicStory } from '#shared/philly/types'

const props = defineProps<{ story: PublicStory }>()
const root = ref<HTMLElement | null>(null)

const W = 320
const H = 200
const PAD = 16

const segs = computed(() => segments(props.story))

const halves = computed(() => {
  const half = props.story.splits[checkpointIndex('half')]
  const finish = props.story.chipSeconds
  if (half == null || finish == null) return null
  const miles = checkpointMiles(checkpointIndex('half'))
  return { first: half / miles, second: (finish - half) / (MARATHON_MILES - miles) }
})

const fastest = computed(() => {
  const s = segs.value
  if (!s.length) return null
  const i = s.reduce((best, seg, k) => (seg.pace < s[best]!.pace ? k : best), 0)
  return { from: i === 0 ? 'Start' : s[i - 1]!.label, to: s[i]!.label, pace: s[i]!.pace }
})

const chart = computed(() => {
  const paces = segs.value.map((s) => s.pace)
  const lo = Math.min(...paces)
  const hi = Math.max(...paces)
  const range = Math.max(30, hi - lo)
  const x = (mile: number) => PAD + (mile / MARATHON_MILES) * (W - PAD * 2)
  // Faster is higher.
  const y = (pace: number) => PAD + ((pace - lo) / range) * (H - PAD * 2)
  const points = segs.value.map((s) => ({ x: x(s.mile), y: y(s.pace) }))
  return {
    points,
    path: points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    halfY: halves.value ? y(halves.value.first) : null,
  }
})

useCardTimeline(root, (tl, q) => {
  const line = q('.shape-line')[0] as SVGPathElement | undefined
  const length = line?.getTotalLength() ?? 0
  tl.from(q('.shape-head > *'), { y: 20, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'expo.out' })
    .fromTo(line ?? [], { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut' }, 0.3)
    .from(q('.shape-dot'), { scale: 0, transformOrigin: 'center', duration: 0.4, stagger: 2.2 / Math.max(1, chart.value.points.length), ease: 'back.out(3)' }, 0.3)
    .from(q('.shape-half'), { opacity: 0, duration: 0.6 }, 1.2)
    .from(q('.shape-meta > *'), { y: 16, opacity: 0, duration: 0.5, stagger: 0.15 }, 2.2)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-cream); --fg: var(--pw-ink)">
    <div class="shape-head">
      <p class="pw-label">Race shape · pace per stretch</p>
      <h2 class="pw-display shape-title">Your 26.2,<br>in one line.</h2>
    </div>

    <svg class="shape-chart pw-visual" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="Pace for each stretch of the race; higher is faster.">
      <line v-if="chart.halfY != null" class="shape-half" :x1="PAD" :x2="W - PAD" :y1="chart.halfY" :y2="chart.halfY" />
      <path class="shape-line" :d="chart.path" />
      <circle v-for="(p, i) in chart.points" :key="i" class="shape-dot" :cx="p.x" :cy="p.y" r="4" />
      <text class="shape-axis" :x="PAD" :y="H - 2">Start</text>
      <text class="shape-axis" :x="W - PAD" :y="H - 2" text-anchor="end">Finish</text>
    </svg>

    <div class="shape-meta pw-body">
      <p v-if="halves">
        First half <strong class="pw-num">{{ formatPace(halves.first) }}</strong>/mi ·
        second half <strong class="pw-num">{{ formatPace(halves.second) }}</strong>/mi
      </p>
      <p v-if="fastest">
        Fastest stretch: {{ fastest.from }} → {{ fastest.to }} at
        <strong class="pw-num">{{ formatPace(fastest.pace) }}</strong>/mi
      </p>
    </div>
  </div>
</template>

<style scoped>
.shape-title {
  font-size: clamp(38px, 12cqi, calc(56px * var(--k, 1)));
}
.shape-chart {
  width: 100%;
  overflow: visible;
}
.shape-line {
  fill: none;
  stroke: var(--pw-cobalt);
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.shape-dot {
  fill: var(--pw-orange);
}
.shape-half {
  stroke: var(--pw-ink);
  stroke-dasharray: 3 5;
  opacity: 0.4;
}
.shape-axis {
  font-family: var(--font-mono);
  font-size: 10px;
  fill: var(--pw-ink);
  opacity: 0.6;
}
.shape-meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 16px;
  max-width: none;
}
</style>
