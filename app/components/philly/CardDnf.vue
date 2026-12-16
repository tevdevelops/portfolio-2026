<script setup lang="ts">
import type { RunnerStory } from '#shared/philly/types'

const props = defineProps<{ story: RunnerStory }>()
const root = ref<HTMLElement | null>(null)

const reached = computed(() => {
  const f = props.story.furthest
  return f ? { label: checkpointProse(f.index), miles: checkpointMiles(f.index) } : null
})

useCardTimeline(root, (tl, q) => {
  tl.from(q('.dnf-line'), { yPercent: 110, duration: 0.9, stagger: 0.15, ease: 'expo.out' })
    .from(q('.dnf-foot > *'), { y: 16, opacity: 0, duration: 0.5, stagger: 0.15 }, 0.8)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-cobalt); --fg: var(--pw-cream)">
    <p class="pw-label">Not this time</p>
    <h2 class="pw-display dnf-title">
      <template v-if="reached">
        <span class="dnf-mask"><span class="dnf-line">You made it</span></span>
        <span class="dnf-mask"><span class="dnf-line">to {{ reached.label }}.</span></span>
      </template>
      <span v-else class="dnf-mask"><span class="dnf-line">You started.</span></span>
    </h2>
    <div class="dnf-foot">
      <p class="pw-body">
        <template v-if="reached">That’s still {{ reached.miles.toFixed(1) }} miles on your own two feet. Most people never toe the line.</template>
        <template v-else>Getting to the start of a marathon is half the work. Most people never do.</template>
      </p>
      <p class="pw-body">Philly’s back next November.</p>
      <div class="dnf-actions">
        <NuxtLink :to="storyPath(MY_BIB)" class="pw-btn pw-btn-solid">Watch Tevin’s story</NuxtLink>
        <NuxtLink :to="PHILLY_HOME" class="pw-btn">Find another runner</NuxtLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dnf-title {
  font-size: clamp(52px, 16cqi, calc(80px * var(--k, 1)));
  color: var(--pw-orange);
}
.dnf-mask {
  display: block;
  overflow: hidden;
  padding-bottom: 0.04em;
}
.dnf-line {
  display: block;
}
.dnf-foot {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.dnf-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 420px;
  margin-top: 8px;
}
</style>
