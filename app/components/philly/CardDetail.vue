<script setup lang="ts">
// The numbers behind a recap card, shown when it is opened full screen.
import { CHECKPOINTS, STORY_INDICES } from '#shared/philly/checkpoints'
import { halfFade, PERSONAS, THRESHOLDS } from '#shared/philly/persona'
import { formatClock, formatPace } from '#shared/philly/time'
import type { RunnerStory } from '#shared/philly/types'

const props = defineProps<{ story: RunnerStory; id: string }>()
const s = computed(() => props.story)

/** Per-stretch rows for the splits table. */
const rows = computed(() => {
  let prev = { t: 0, m: 0, rank: null as number | null }
  return STORY_INDICES.flatMap((i) => {
    const t = s.value.splits[i]
    const c = CHECKPOINTS[i]!
    if (t == null) return []
    const rank = s.value.ranks[i] ?? null
    const row = {
      label: c.label,
      elapsed: formatClock(t),
      pace: formatPace((t - prev.t) / (c.miles - prev.m)),
      rank,
      moved: prev.rank != null && rank != null ? prev.rank - rank : null,
    }
    prev = { t, m: c.miles, rank }
    return [row]
  })
})
const fade = computed(() => halfFade(s.value.splits))
</script>

<template>
  <div class="cd">
    <template v-if="id === 'intro'">
      <dl class="cd-grid">
        <div><dt>Bib</dt><dd>{{ s.bib }}</dd></div>
        <div><dt>Division</dt><dd>{{ divisionLabel(s.division) }}</dd></div>
        <div><dt>From</dt><dd>{{ [s.city, s.state].filter(Boolean).join(', ') || '—' }}</dd></div>
        <div><dt>Age</dt><dd>{{ s.age ?? '—' }}</dd></div>
      </dl>
    </template>

    <template v-else-if="id === 'finish'">
      <dl class="cd-grid">
        <div><dt>Chip time</dt><dd>{{ formatClock(s.chipSeconds ?? 0) }}</dd></div>
        <div><dt>Gun time</dt><dd>{{ s.gunSeconds ? formatClock(s.gunSeconds) : '—' }}</dd></div>
        <div><dt>Avg pace</dt><dd>{{ formatPace(averagePace(s) ?? 0) }}/mi</dd></div>
        <div><dt>Gun → start line</dt><dd>{{ s.gunSeconds && s.chipSeconds ? formatClock(s.gunSeconds - s.chipSeconds) : '—' }}</dd></div>
      </dl>
      <p class="cd-note">Chip time starts when you cross the start mat; gun time starts when the race does. Placings use chip time.</p>
    </template>

    <template v-else-if="id === 'field'">
      <dl class="cd-grid">
        <div><dt>Finishers</dt><dd>{{ fmt(s.totals.finishers) }}</dd></div>
        <div><dt>Behind you</dt><dd>{{ fmt(s.totals.finishers - (s.place?.overall ?? 0)) }}</dd></div>
        <div><dt>Ahead of you</dt><dd>{{ fmt((s.place?.overall ?? 1) - 1) }}</dd></div>
        <div><dt>Beat</dt><dd>{{ (s.beatPercent ?? 0).toFixed(1) }}%</dd></div>
      </dl>
      <p class="cd-note">“Beat” is the share of finishers with a slower chip time. Non-finishers aren’t counted.</p>
    </template>

    <template v-else-if="id === 'shape' || id === 'move'">
      <table class="cd-table">
        <thead><tr><th>Checkpoint</th><th>Elapsed</th><th>Stretch pace</th><th>Rank</th><th>Moved</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.label" :class="{ hot: id === 'move' && s.biggestMove && r.label === checkpointLabel(s.biggestMove.to) }">
            <td>{{ r.label }}</td>
            <td>{{ r.elapsed }}</td>
            <td>{{ r.pace }}/mi</td>
            <td>{{ r.rank ? fmt(r.rank) : '—' }}</td>
            <td>{{ r.moved == null ? '' : r.moved > 0 ? `+${fmt(r.moved)}` : fmt(r.moved) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="cd-note">Rank at each mat is among everyone with a time there. “Moved” is places gained since the previous mat.</p>
    </template>

    <template v-else-if="id === 'places'">
      <dl class="cd-grid">
        <div><dt>{{ divisionLabel(s.division) }}</dt><dd>{{ fmt(s.place?.division ?? 0) }} / {{ fmt(s.totals.division) }}</dd></div>
        <div><dt>All {{ genderLabel(s.gender) }}</dt><dd>{{ fmt(s.place?.gender ?? 0) }} / {{ fmt(s.totals.gender) }}</dd></div>
        <div><dt>Overall</dt><dd>{{ fmt(s.place?.overall ?? 0) }} / {{ fmt(s.totals.finishers) }}</dd></div>
      </dl>
    </template>

    <template v-else-if="id === 'persona' && s.persona">
      <dl class="cd-grid">
        <div><dt>Personality</dt><dd>{{ PERSONAS[s.persona].name }}</dd></div>
        <div><dt>Second half vs first</dt><dd>{{ fade == null ? '—' : `${fade > 0 ? '+' : ''}${(fade * 100).toFixed(1)}%` }}</dd></div>
      </dl>
      <p class="cd-note">
        First match wins: Hit The Wall (2nd half &gt;{{ THRESHOLDS.wallFade * 100 }}% slower, or a late stretch &gt;{{ THRESHOLDS.wallSegmentFade * 100 }}% off first-half pace) →
        Late Surger (passed {{ THRESHOLDS.surgeShareOfField * 100 }}% of the field after 35K) → Steady Climber (moved up at every mat) →
        Closer (negative split) → Metronome (within {{ THRESHOLDS.metronome * 100 }}%) → Went Out Hot.
      </p>
    </template>
  </div>
</template>

<style scoped>
.cd {
  font-family: var(--font-sans);
  font-size: 15px;
}
.cd-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 16px;
  margin: 0;
}
.cd-grid dt {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.7;
}
.cd-grid dd {
  margin: 4px 0 0;
  font-family: var(--pw-display);
  font-size: 24px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.cd-note {
  margin: 16px 0 0;
  opacity: 0.75;
  max-width: 60ch;
}
.cd-table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}
.cd-table th,
.cd-table td {
  padding: 8px 6px;
  border-bottom: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  text-align: right;
}
.cd-table th:first-child,
.cd-table td:first-child {
  text-align: left;
}
.cd-table th {
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.7;
}
.cd-table tr.hot td {
  color: var(--pw-orange);
  font-weight: 700;
}
</style>
