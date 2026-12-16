<script setup lang="ts">
import { formatClock } from '#shared/philly/time'

/** Static stand-in for the particle field: finish times in 10-minute bars, with the runner marked. */
const props = defineProps<{ times: number[]; myTime: number }>()

const W = 320
const H = 200
const BIN = 600

const bars = computed(() => {
  const start = Math.floor((props.times[0] ?? 0) / BIN) * BIN
  const end = Math.ceil((props.times[props.times.length - 1] ?? 0) / BIN) * BIN
  const count = Math.max(1, (end - start) / BIN)
  const counts = new Array<number>(count).fill(0)
  for (const t of props.times) counts[Math.min(count - 1, Math.floor((t - start) / BIN))]!++
  const tallest = Math.max(...counts)
  const w = W / count
  const x = (t: number) => ((t - start) / (end - start)) * W
  return {
    rects: counts.map((c, i) => ({ x: i * w, w: Math.max(1, w - 1), h: (c / tallest) * (H - 24) })),
    me: x(props.myTime),
    ticks: [3, 4, 5, 6, 7].map((h) => h * 3600).filter((t) => t > start && t < end).map((t) => ({ x: x(t), label: `${t / 3600}h` })),
  }
})
</script>

<template>
  <svg class="field-histogram" :viewBox="`0 0 ${W} ${H + 18}`" role="img" :aria-label="`Finish times of every finisher; yours, ${formatClock(myTime)}, is marked.`">
    <rect v-for="(r, i) in bars.rects" :key="i" :x="r.x" :y="H - r.h" :width="r.w" :height="r.h" class="bar" />
    <line :x1="bars.me" :x2="bars.me" y1="8" :y2="H" class="me" />
    <circle :cx="bars.me" cy="8" r="4" class="me-dot" />
    <g v-for="t in bars.ticks" :key="t.label">
      <text :x="t.x" :y="H + 14" class="tick">{{ t.label }}</text>
    </g>
  </svg>
</template>

<style scoped>
.field-histogram {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.bar {
  fill: var(--pw-cream);
  opacity: 0.55;
}
.me {
  stroke: var(--pw-orange);
  stroke-width: 2;
}
.me-dot {
  fill: var(--pw-orange);
}
.tick {
  fill: var(--pw-cream);
  opacity: 0.6;
  font-family: var(--font-mono);
  font-size: 10px;
  text-anchor: middle;
}
</style>
