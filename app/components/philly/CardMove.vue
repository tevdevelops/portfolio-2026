<script setup lang="ts">
import type { PublicStory } from '#shared/philly/types'

/** Only shown when the runner gained places somewhere (biggestMove is null otherwise). */
const props = defineProps<{ story: PublicStory }>()
const root = ref<HTMLElement | null>(null)

const move = computed(() => props.story.biggestMove!)
const from = computed(() => checkpointLabel(move.value.from))
const to = computed(() => checkpointLabel(move.value.to))
const shown = ref(fmt(move.value.passed))

/** Dots that stream backwards past the runner. */
const crowd = Array.from({ length: 28 }, (_, i) => ({ top: 10 + ((i * 37) % 80), delay: (i * 0.13) % 1.4 }))

useCardTimeline(root, (tl, q) => {
  tl.from(q('.move-head > *'), { y: 20, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'expo.out' })
  countUp(tl, move.value.passed, (v) => (shown.value = fmt(v)), { duration: 2.4 }, 0.4)
  tl.fromTo(q('.move-num'), { '--wdth': 150 }, { '--wdth': 100, duration: 2.4, ease: 'expo.out' }, 0.4)
  q('.move-crowd i').forEach((dot, i) => {
    tl.fromTo(dot, { xPercent: 0, x: 0 }, { x: -480, duration: 1.6, ease: 'none', repeat: 2 }, 0.4 + crowd[i]!.delay)
  })
  tl.from(q('.move-me'), { x: -60, duration: 1.2, ease: 'expo.out' }, 0.4)
  tl.from(q('.move-foot'), { y: 16, opacity: 0, duration: 0.5 }, 2)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-orange); --fg: var(--pw-ink)">
    <div class="move-head">
      <p class="pw-label">Your biggest move</p>
      <p class="pw-body move-where">Between {{ from }} and {{ to }}</p>
    </div>

    <p class="pw-display move-num pw-num">+{{ shown }}</p>
    <p class="pw-display move-word">people passed.</p>

    <div class="move-crowd pw-visual" aria-hidden="true">
      <i v-for="(d, i) in crowd" :key="i" :style="{ top: `${d.top}%`, left: `${60 + ((i * 53) % 40)}%` }" />
      <b class="move-me" />
    </div>

    <p class="pw-body move-foot">Somewhere out there, they’re still wondering who that was.</p>
  </div>
</template>

<style scoped>
.move-num {
  --wght: 900;
  font-size: clamp(64px, 19cqi, calc(112px * var(--k, 1)));
  white-space: nowrap;
}
/* Side by side, the number (up to "+9,999", about 3.9em) must fit its column. */
@container card (min-width: 720px) {
  .move-num {
    font-size: clamp(48px, 9cqi, calc(112px * var(--k, 1)));
  }
}
.move-word {
  font-size: clamp(30px, 9cqi, calc(42px * var(--k, 1)));
}
.move-where {
  font-size: 22px;
  font-weight: 600;
}
.move-crowd {
  position: relative;
  height: clamp(72px, 30cqb, 320px);
  margin: 0 -24px;
  overflow: hidden;
}
.move-crowd i {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--pw-ink);
  opacity: 0.5;
}
.move-me {
  position: absolute;
  top: 50%;
  left: 40%;
  width: 18px;
  height: 18px;
  margin-top: -9px;
  border-radius: 50%;
  background: var(--pw-cream);
  box-shadow: 0 0 0 4px var(--pw-ink);
}
</style>
