<script setup lang="ts">
import type { ExperimentsCollectionItem } from '@nuxt/content'
import ExperimentPreview from './ExperimentPreview.vue'

/** An Experiment on the Lab page: a live preview in place of a cover, then the Case Study card layout. */
defineProps<{ experiment: ExperimentsCollectionItem }>()
</script>

<template>
  <article class="group border-b border-rule">
    <NuxtLink :to="experiment.path" class="block px-6 py-10 md:px-10">
      <ExperimentPreview :preview="experiment.preview" class="aspect-[16/9] w-full" />
      <div class="mt-6 flex justify-between font-mono text-xs uppercase text-muted">
        <span>Experiment</span>
        <span>{{ experiment.status === 'in-progress' ? 'In progress' : experiment.year }}</span>
      </div>
      <h2 class="mt-3 text-3xl font-bold tracking-tight group-hover:text-accent md:text-4xl">
        {{ experiment.name }} <span aria-hidden="true">→</span>
      </h2>
      <p class="mt-3 max-w-3xl leading-relaxed text-muted">{{ experiment.blurb }}</p>
      <ul class="mt-5 flex flex-wrap gap-2 font-mono text-xs" aria-label="Stack">
        <li v-for="s in experiment.stack" :key="s" class="border border-rule px-2 py-1">{{ s }}</li>
      </ul>
    </NuxtLink>
  </article>
</template>
