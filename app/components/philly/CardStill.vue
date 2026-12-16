<script setup lang="ts">
import type { Component } from 'vue'
import type { FieldData, RunnerStory } from '#shared/philly/types'
import { STORY_STATIC } from '~/composables/useStoryPlayer'

/**
 * A card frozen in its final state and shrunk to fit its box, like a contact-sheet print.
 * It renders at phone size (390×693) and scales down, so the type keeps its proportions.
 */
defineProps<{ component: Component; story: RunnerStory; field: FieldData | null }>()
provide(STORY_STATIC, true)

const W = 390
const H = 693
const box = ref<HTMLElement | null>(null)
const { width } = useElementSize(box)
const scale = computed(() => (width.value || W) / W)
</script>

<template>
  <div ref="box" class="still" aria-hidden="true">
    <div class="still-inner pw-cq" :style="{ width: `${W}px`, height: `${H}px`, transform: `scale(${scale})` }">
      <component :is="component" :story="story" :field="field" />
    </div>
  </div>
</template>

<style scoped>
.still {
  position: relative;
  aspect-ratio: 390 / 693;
  overflow: hidden;
  pointer-events: none;
}
.still-inner {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: 0 0;
}
</style>
