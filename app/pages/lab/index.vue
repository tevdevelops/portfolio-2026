<script setup lang="ts">
const { data: experiments } = await useAsyncData('lab', () =>
  queryCollection('experiments').order('order', 'ASC').all())

useSiteSeo({
  title: 'Lab',
  description: 'Experiments by Tevin Rivera: small interactive pieces about data, motion and play.',
})
</script>

<template>
  <div class="mx-auto max-w-7xl">
    <header class="border-b border-rule px-6 py-14 md:px-10 md:py-20">
      <h1 class="text-4xl font-bold tracking-tight md:text-6xl">Lab</h1>
      <p class="mt-4 max-w-xl text-lg leading-snug text-muted">
        Small interactive pieces: data, motion, play. Each one is a working thing you can poke at.
      </p>
      <p class="mt-8 font-mono text-xs text-muted uppercase">
        Experiments / {{ String(experiments?.length ?? 0).padStart(2, '0') }}
      </p>
    </header>

    <section aria-label="Experiments">
      <LabExperimentCard v-for="e in experiments" :key="e.path" :experiment="e" />

      <!-- Keeps a lone Experiment from looking orphaned; drop once there are two. -->
      <article v-if="(experiments?.length ?? 0) < 2" class="border-b border-rule px-6 py-10 md:px-10">
        <div class="media-placeholder aspect-[16/9] w-full" />
        <div class="mt-6 flex justify-between font-mono text-xs uppercase text-muted">
          <span>Experiment</span>
          <span>In progress</span>
        </div>
        <h2 class="mt-3 text-3xl font-bold tracking-tight text-muted md:text-4xl">Next experiment</h2>
        <p class="mt-3 leading-relaxed text-muted">Something is cooking.</p>
      </article>
    </section>
  </div>
</template>
