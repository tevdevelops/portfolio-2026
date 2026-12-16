<script setup lang="ts">
import type { ExperimentsCollectionItem } from '@nuxt/content'
import ExperimentPreview from './ExperimentPreview.vue'

/** Compact Experiment row for the home page; the preview holds still to keep the page calm. */
defineProps<{ experiment: ExperimentsCollectionItem }>()
</script>

<template>
  <div class="grid gap-4 border-t border-rule py-5 md:grid-cols-[11rem_1fr]">
    <NuxtLink :to="experiment.path" class="block" tabindex="-1" aria-hidden="true">
      <ExperimentPreview :preview="experiment.preview" :animate="false" class="aspect-[16/9] w-full" />
    </NuxtLink>
    <div>
      <NuxtLink :to="experiment.path" class="font-bold hover:text-accent">{{ experiment.name }} →</NuxtLink>
      <p class="mt-1 text-muted">{{ experiment.blurb }}</p>
      <p class="mt-2 font-mono text-xs">
        <NuxtLink to="/lab" class="hover:text-accent">All experiments →</NuxtLink>
      </p>
    </div>
  </div>
</template>
