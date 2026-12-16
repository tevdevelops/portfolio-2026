<script setup lang="ts">
/**
 * Pace compare: the runner's pace per stretch against field, gender and division medians,
 * or any other bib. Tap a stretch to see the gap and the places gained or lost there.
 */
import { CHECKPOINTS, STORY_INDICES } from '#shared/philly/checkpoints'
import { parseBibInput } from '#shared/philly/input'
import { formatPace } from '#shared/philly/time'
import { stretchPaces, type MedianData } from '#shared/philly/toys'
import type { PublicStory } from '#shared/philly/types'

const props = defineProps<{ story: PublicStory }>()

const { data: medians } = useFetch<MedianData>('/lab-assets/philly-wrapped/medians-2026.json', { server: false })

const other = ref<PublicStory | null>(null)
const otherInput = ref('')
const otherError = ref('')
async function loadOther() {
  const bib = parseBibInput(otherInput.value)
  if (!bib) return (otherError.value = 'Enter a bib number.')
  try {
    other.value = await $fetch<PublicStory>(`/api/philly-wrapped/2026/${bib}`, { query: { for: 'compare' } })
    otherError.value = ''
    on.bib = true
  } catch {
    otherError.value = `No runner with bib ${bib}.`
  }
}

const on = reactive({ all: true, gender: false, division: false, bib: false })

const series = computed(() => {
  const m = medians.value
  const list: { key: keyof typeof on | 'you'; label: string; color: string; dash?: string; paces: (number | null)[] }[] = [
    { key: 'you', label: 'You', color: 'var(--pw-orange)', paces: stretchPaces(props.story.splits) },
  ]
  if (m && on.all) list.push({ key: 'all', label: 'Field median', color: 'var(--pw-cream)', dash: '4 6', paces: m.all })
  if (m && on.gender && m.gender[props.story.gender]) list.push({ key: 'gender', label: `Median ${genderLabel(props.story.gender).replace(/s$/, '')}`, color: '#8fa2ff', dash: '2 4', paces: m.gender[props.story.gender]! })
  if (m && on.division && m.division[props.story.division]) list.push({ key: 'division', label: `Median ${divisionLabel(props.story.division)}`, color: '#ffd166', dash: '8 4', paces: m.division[props.story.division]! })
  if (on.bib && other.value) list.push({ key: 'bib', label: `Bib #${other.value.bib}`, color: '#5ce1a5', paces: stretchPaces(other.value.splits) })
  return list
})

const W = 600
const H = 300
const PAD = { l: 44, r: 12, t: 16, b: 28 }
const labels = STORY_INDICES.map((i) => CHECKPOINTS[i]!.label)
const colW = (W - PAD.l - PAD.r) / labels.length

const scale = computed(() => {
  const all = series.value.flatMap((s) => s.paces.filter((p): p is number => p != null))
  const lo = Math.floor(Math.min(...all) / 30) * 30
  const hi = Math.ceil(Math.max(...all) / 30) * 30
  const y = (p: number) => PAD.t + ((p - lo) / Math.max(30, hi - lo)) * (H - PAD.t - PAD.b)
  const ticks = [] as number[]
  for (let v = lo; v <= hi; v += hi - lo > 240 ? 60 : 30) ticks.push(v)
  return { y, ticks }
})

const x = (k: number) => PAD.l + colW * k + colW / 2
function path(paces: (number | null)[]) {
  let d = ''
  let pen = false
  paces.forEach((p, k) => {
    if (p == null) return (pen = false)
    d += `${pen ? 'L' : 'M'}${x(k).toFixed(1)},${scale.value.y(p).toFixed(1)} `
    pen = true
  })
  return d
}

const selected = ref<number | null>(null)
const detail = computed(() => {
  const k = selected.value
  if (k == null) return null
  const you = series.value[0]!.paces[k]
  const ranks = STORY_INDICES.map((i) => props.story.ranks[i] ?? null)
  const before = k > 0 ? ranks[k - 1] : null
  const after = ranks[k]
  return {
    from: k === 0 ? 'Start' : labels[k - 1],
    to: labels[k],
    you,
    moved: before != null && after != null ? before - after : null,
    vs: series.value.slice(1).map((s) => ({ label: s.label, color: s.color, pace: s.paces[k], gap: you != null && s.paces[k] != null ? you - s.paces[k]! : null })),
  }
})
</script>

<template>
  <div class="pc" data-no-tap>
    <p class="pw-label">Pace compare · seconds per mile, faster is higher</p>

    <div class="pc-chips" role="group" aria-label="Compare against">
      <button type="button" class="pc-chip" :aria-pressed="on.all" @click="on.all = !on.all">Field median</button>
      <button type="button" class="pc-chip" :aria-pressed="on.gender" @click="on.gender = !on.gender">{{ genderLabel(story.gender) }}</button>
      <button type="button" class="pc-chip" :aria-pressed="on.division" @click="on.division = !on.division">{{ divisionLabel(story.division) }}</button>
      <form class="pc-bib" @submit.prevent="loadOther">
        <input v-model="otherInput" inputmode="numeric" placeholder="Any bib" aria-label="Compare with bib">
        <button type="submit" class="pc-chip" :aria-pressed="on.bib && !!other">Add</button>
      </form>
    </div>
    <p v-if="otherError" class="pc-error">{{ otherError }}</p>

    <svg class="pc-chart" :viewBox="`0 0 ${W} ${H}`" role="img" aria-label="Pace per stretch for you and the comparisons">
      <g v-for="v in scale.ticks" :key="v">
        <line :x1="PAD.l" :x2="W - PAD.r" :y1="scale.y(v)" :y2="scale.y(v)" class="pc-grid" />
        <text :x="PAD.l - 6" :y="scale.y(v) + 3" class="pc-tick" text-anchor="end">{{ formatPace(v) }}</text>
      </g>
      <g v-for="(l, k) in labels" :key="l">
        <rect
          :x="PAD.l + colW * k"
          :y="PAD.t"
          :width="colW"
          :height="H - PAD.t - PAD.b"
          class="pc-col"
          :class="{ on: selected === k }"
          role="button"
          tabindex="0"
          :aria-label="`Stretch to ${l}`"
          @click="selected = selected === k ? null : k"
          @keydown.enter.prevent="selected = selected === k ? null : k"
        />
        <text :x="x(k)" :y="H - 8" class="pc-tick" text-anchor="middle">{{ l }}</text>
      </g>
      <path v-for="s in [...series].reverse()" :key="s.key" :d="path(s.paces)" class="pc-line" :stroke="s.color" :stroke-dasharray="s.dash" :stroke-width="s.key === 'you' ? 4 : 2" />
      <circle v-for="(p, k) in series[0]!.paces" v-show="p != null" :key="k" :cx="x(k)" :cy="scale.y(p ?? 0)" r="4.5" class="pc-dot" />
    </svg>

    <ul class="pc-legend">
      <li v-for="s in series" :key="s.key"><i :style="{ background: s.color }" />{{ s.label }}</li>
    </ul>

    <div class="pc-detail" aria-live="polite">
      <template v-if="detail">
        <p class="pw-label">{{ detail.from }} → {{ detail.to }}</p>
        <p class="pc-big">
          You ran <strong>{{ detail.you ? formatPace(detail.you) : '—' }}</strong>/mi
          <template v-if="detail.moved != null">
            and {{ detail.moved >= 0 ? 'passed' : 'gave up' }} <strong>{{ fmt(Math.abs(detail.moved)) }}</strong> places.
          </template>
        </p>
        <ul class="pc-vs">
          <li v-for="v in detail.vs" :key="v.label">
            <i :style="{ background: v.color }" />{{ v.label }}: {{ v.pace ? formatPace(v.pace) : '—' }}/mi
            <strong v-if="v.gap != null">{{ v.gap > 0 ? `${Math.round(v.gap)}s slower` : `${Math.round(-v.gap)}s faster` }}</strong>
          </li>
        </ul>
      </template>
      <p v-else class="pc-hint">Tap a stretch on the chart to break it down.</p>
    </div>
  </div>
</template>

<style scoped>
.pc {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 16px 16px 24px;
  background: var(--pw-cobalt);
  color: var(--pw-cream);
  font-family: var(--font-sans);
}
.pc-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pc-chip {
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
  cursor: pointer;
}
.pc-chip[aria-pressed='true'] {
  background: var(--pw-cream);
  color: var(--pw-cobalt);
}
.pc-bib {
  display: flex;
  gap: 4px;
}
.pc-bib input {
  width: 96px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-family: var(--font-mono);
  font-size: 16px;
}
.pc-error {
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
}
.pc-chart {
  width: 100%;
  height: auto;
  max-height: 46vh;
}
.pc-grid {
  stroke: currentColor;
  opacity: 0.15;
}
.pc-tick {
  fill: currentColor;
  opacity: 0.7;
  font-family: var(--font-mono);
  font-size: 10px;
}
.pc-col {
  fill: transparent;
  cursor: pointer;
}
.pc-col:hover,
.pc-col:focus-visible {
  fill: rgb(255 255 255 / 0.06);
  outline: none;
}
.pc-col.on {
  fill: rgb(255 255 255 / 0.14);
}
.pc-line {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
.pc-dot {
  fill: var(--pw-orange);
  pointer-events: none;
}
.pc-legend,
.pc-vs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
}
.pc-legend i,
.pc-vs i {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 6px;
  border-radius: 50%;
}
.pc-detail {
  min-height: 96px;
  padding: 12px;
  border-radius: 12px;
  background: rgb(0 0 0 / 0.2);
}
.pc-big {
  margin: 6px 0 8px;
  font-size: 18px;
}
.pc-vs {
  flex-direction: column;
}
.pc-vs strong {
  margin-left: 6px;
}
.pc-hint {
  margin: 0;
  opacity: 0.7;
}
</style>
