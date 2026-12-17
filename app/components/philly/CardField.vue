<script setup lang="ts">
import { gsap } from 'gsap'
import type { FieldData, PublicStory } from '#shared/philly/types'
import FieldCanvas from './FieldCanvas.vue'
import FieldHistogram from './FieldHistogram.vue'

const props = defineProps<{ story: PublicStory; field: FieldData | null }>()
const root = ref<HTMLElement | null>(null)
const motion = useLabMotion()

const beat = computed(() => props.story.beatPercent ?? 0)
const shown = ref(beat.value.toFixed(1))
const myIndex = computed(() => (props.field && props.story.chipSeconds ? indexOfTime(props.field.times, props.story.chipSeconds) : -1))

// Weak devices skip the particle field; FieldCanvas also bails out if the frame rate drops.
const lowPower = ref(false)
onMounted(() => {
  lowPower.value = (navigator.hardwareConcurrency ?? 8) <= 2
})
const animated = computed(() => motion.value && !lowPower.value && myIndex.value >= 0)

// The count-up waits for the dots to land, so it runs outside the card timeline.
let reveal: gsap.core.Timeline | null = null
const landed = ref(false)
function onLanded() {
  landed.value = true
  if (!root.value) return
  reveal = gsap.timeline()
  reveal.from(root.value.querySelectorAll('.field-result'), { y: 24, opacity: 0, duration: 0.6, ease: 'expo.out' })
  countUp(reveal, beat.value, (v) => (shown.value = v.toFixed(1)), { duration: 1.4 }, 0.1)
}
onBeforeUnmount(() => reveal?.kill())

useCardTimeline(root, (tl, q) => {
  tl.from(q('.field-head > *'), { y: 20, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'expo.out' })
  if (!animated.value) tl.from(q('.field-result'), { opacity: 0, duration: 0.6 }, 0.6)
})
</script>

<template>
  <div ref="root" class="pw-card field-card" style="--bg: var(--pw-ink); --fg: var(--pw-cream)">
    <div class="field-head">
      <h2 class="pw-display field-title">{{ fmt(story.totals.finishers) }} finishers.<br>One of them is you.</h2>
    </div>

    <div class="field-stage pw-visual">
      <FieldCanvas
        v-if="animated && field"
        :times="field.times"
        :my-index="myIndex"
        @landed="onLanded"
        @fallback="lowPower = true"
      />
      <FieldHistogram v-else-if="field && story.chipSeconds" :times="field.times" :my-time="story.chipSeconds" />
    </div>

    <p class="field-result pw-display" :style="animated && !landed ? { visibility: 'hidden' } : undefined">
      You beat <span class="pw-num field-pct">{{ shown }}%</span><br>of them.
    </p>
  </div>
</template>

<style scoped>
.field-card {
  justify-content: space-between;
}
.field-title {
  font-size: clamp(34px, 10cqi, calc(48px * var(--k, 1)));
}
/* Side by side, "FINISHERS." can't wrap and gets ~37% of the card; size it from the card width. */
@container card (min-width: 720px) {
  .field-title {
    font-size: clamp(30px, 5.4cqi, calc(48px * var(--k, 1)));
  }
}
.field-stage {
  position: relative;
  flex: 1;
  min-height: 180px;
  margin: 0 -8px;
}
@container card (min-width: 720px) {
  .field-stage {
    height: 62cqb;
    margin: 0;
  }
}
.field-result {
  font-size: clamp(30px, 9cqi, calc(42px * var(--k, 1)));
}
.field-pct {
  --wdth: 130;
  color: var(--pw-orange);
}
</style>
