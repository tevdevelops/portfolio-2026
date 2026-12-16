<script setup lang="ts">
import type { ExperimentsCollectionItem } from '@nuxt/content'
import PreviewPhillyWrapped from './PreviewPhillyWrapped.vue'

/** Picks the live preview an Experiment declares in its `preview` field. */
// A missing Boolean prop is `false` in Vue, so default it explicitly: previews play unless told not to.
withDefaults(defineProps<{ preview: ExperimentsCollectionItem['preview']; animate?: boolean }>(), { animate: true })
const previews = { 'philly-wrapped': PreviewPhillyWrapped }
</script>

<template>
  <div class="ep">
    <component :is="previews[preview]" :animate="animate" class="ep-inner" />
  </div>
</template>

<style scoped>
.ep {
  container-type: inline-size;
}
.ep-inner {
  width: 100%;
  height: 100%;
}
</style>
