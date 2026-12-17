<script setup lang="ts">
import type { PublicStory } from '#shared/philly/types'

const props = defineProps<{ story: PublicStory }>()
const root = ref<HTMLElement | null>(null)

const rows = computed(() => {
  const { place, totals, gender, division } = props.story
  if (!place) return []
  return [
    { label: divisionLabel(division), place: place.division, of: totals.division },
    { label: `All ${genderLabel(gender)}`, place: place.gender, of: totals.gender },
    { label: 'Everyone', place: place.overall, of: totals.finishers },
  ].map((r) => ({ ...r, ahead: 1 - (r.place - 1) / Math.max(1, r.of) }))
})

useCardTimeline(root, (tl, q) => {
  tl.from(q('.places-head > *'), { y: 20, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'expo.out' })
    .from(q('.places-row'), { x: -40, opacity: 0, duration: 0.6, stagger: 0.35, ease: 'expo.out' }, 0.4)
    .from(q('.places-fill'), { scaleX: 0, duration: 1.2, stagger: 0.35, ease: 'expo.out' }, 0.6)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-cobalt); --fg: var(--pw-cream)">
    <div class="places-head">
      <p class="pw-label">Where you landed</p>
      <h2 class="pw-display places-title">The<br>standings.</h2>
    </div>

    <ol class="places-list pw-visual">
      <li v-for="r in rows" :key="r.label" class="places-row">
        <div class="places-line">
          <span class="pw-label">{{ r.label }}</span>
          <span class="pw-num places-of">of {{ fmt(r.of) }}</span>
        </div>
        <p class="pw-display pw-num places-place">#{{ fmt(r.place) }}</p>
        <div class="places-track" aria-hidden="true">
          <span class="places-fill" :style="{ transform: `scaleX(${r.ahead})` }" />
        </div>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.places-title {
  font-size: clamp(44px, 14cqi, calc(64px * var(--k, 1)));
}
/*
 * Side by side, "STANDINGS." (about 5.8em, and it can't wrap) has to fit a text column
 * of roughly 37% of the card, so size it from the card width rather than capping it.
 */
@container card (min-width: 720px) {
  .places-title {
    font-size: clamp(32px, 5.4cqi, calc(64px * var(--k, 1)));
  }
}
.places-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.places-line {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.places-of {
  font-family: var(--font-mono);
  font-size: 12px;
  opacity: 0.7;
}
.places-place {
  font-size: clamp(40px, 13cqi, calc(56px * var(--k, 1)));
  color: var(--pw-orange);
}
.places-track {
  height: 6px;
  margin-top: 6px;
  border-radius: 3px;
  background: rgb(255 255 255 / 0.2);
  overflow: hidden;
}
.places-fill {
  display: block;
  height: 100%;
  background: var(--pw-cream);
  transform-origin: left;
}
</style>
