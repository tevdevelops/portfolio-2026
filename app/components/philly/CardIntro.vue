<script setup lang="ts">
import type { PublicStory } from '#shared/philly/types'

const props = defineProps<{ story: PublicStory }>()
const root = ref<HTMLElement | null>(null)
const name = computed(() => props.story.firstName.trim() || 'runner')

useCardTimeline(root, (tl, q) => {
  tl.from(q('.intro-bg'), { xPercent: 60, '--wdth': 50, duration: 1.4, ease: 'expo.out' }, 0)
    .from(q('.intro-line'), { yPercent: 110, '--wdth': 50, duration: 0.9, ease: 'expo.out', stagger: 0.12 }, 0.1)
    .from(q('.pw-label, .pw-body'), { y: 16, opacity: 0, duration: 0.6, stagger: 0.15 }, 0.6)
    .to(q('.intro-bg'), { '--wdth': 150, duration: 3, ease: 'sine.inOut' }, 1.2)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-orange); --fg: var(--pw-ink)">
    <span class="intro-bg pw-display" aria-hidden="true">26.2</span>
    <p class="pw-label">Philadelphia Marathon · 2026</p>
    <h2 class="pw-display intro-title">
      <span class="intro-mask"><span class="intro-line">Hey</span></span>
      <span class="intro-mask"><span class="intro-line">{{ name }}.</span></span>
    </h2>
    <p class="pw-body">
      26.2 miles through Philly. {{ fmt(story.totals.finishers) }} finishers. Let’s run it back.
    </p>
  </div>
</template>

<style scoped>
.intro-title {
  font-size: clamp(64px, 22cqi, calc(112px * var(--k, 1)));
  overflow-wrap: anywhere;
}
.intro-mask {
  display: block;
  overflow: hidden;
  padding-bottom: 0.04em;
}
.intro-line {
  display: block;
}
.intro-bg {
  --wght: 900;
  position: absolute;
  right: -0.1em;
  bottom: -0.12em;
  font-size: 220px;
  color: var(--pw-cream);
  opacity: 0.35;
  pointer-events: none;
}
</style>
