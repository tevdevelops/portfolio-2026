<script setup lang="ts">
import { formatClock, formatPace } from '#shared/philly/time'
import type { RunnerStory } from '#shared/philly/types'

const props = defineProps<{ story: RunnerStory }>()
const root = ref<HTMLElement | null>(null)

const chip = computed(() => props.story.chipSeconds ?? 0)
const shown = ref(formatClock(chip.value))
const pace = computed(() => formatPace(averagePace(props.story) ?? 0))
/** Gun time minus chip time: how long after the gun they crossed the start line. */
const corralWait = computed(() => {
  const { gunSeconds, chipSeconds } = props.story
  return gunSeconds && chipSeconds && gunSeconds - chipSeconds >= 60 ? gunSeconds - chipSeconds : null
})

useCardTimeline(root, (tl, q) => {
  tl.from(q('.pw-label'), { y: 16, opacity: 0, duration: 0.5 }, 0)
  countUp(tl, chip.value, (v) => (shown.value = formatClock(v)), { duration: 2.2, ease: 'power4.out' }, 0.2)
  tl.fromTo(q('.finish-time'), { '--wdth': 150 }, { '--wdth': 60, duration: 2.2, ease: 'power4.out' }, 0.2)
    .to(q('.finish-time'), { '--wdth': 100, duration: 0.5, ease: 'back.out(3)' })
    .from(q('.finish-meta > *'), { y: 20, opacity: 0, duration: 0.5, stagger: 0.18 }, '-=0.2')
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-cobalt); --fg: var(--pw-cream)">
    <p class="pw-label">You crossed the line in</p>
    <p class="pw-display pw-num finish-time" :aria-label="formatClock(chip)">{{ shown }}</p>
    <div class="finish-meta">
      <p class="pw-body">That’s <strong class="pw-num">{{ pace }}</strong> a mile, every mile, for 26.2 of them.</p>
      <p v-if="corralWait" class="pw-body finish-aside">
        Fun fact: you crossed the start {{ formatClock(corralWait) }} after the gun went off.
      </p>
    </div>
  </div>
</template>

<style scoped>
.finish-time {
  font-size: clamp(64px, 21cqi, calc(104px * var(--k, 1)));
  color: var(--pw-orange);
  white-space: nowrap;
}
.finish-meta {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.finish-aside {
  font-size: 15px;
  opacity: 0.75;
}
</style>
