<script setup lang="ts">
import type { FieldData, RunnerStory } from '#shared/philly/types'

definePageMeta({ layout: 'lab' })

const route = useRoute()
const bib = computed(() => String(route.params.bib))

useSiteSeo({
  title: 'Philly Wrapped ’26',
  description: 'A 2026 Philadelphia Marathon finish, played back as a Wrapped-style story.',
})

// Client-only route (see routeRules): the story and field load in the browser.
const { data: story, error, status } = useFetch<RunnerStory>(() => `/api/philly-wrapped/2026/${bib.value}`, {
  server: false,
})
const { data: field } = useFetch<FieldData>('/lab-assets/philly-wrapped/field-2026.json', { server: false })

const notFound = computed(() => error.value?.statusCode === 404 || error.value?.statusCode === 400)
</script>

<template>
  <PhillyStory v-if="story" :story="story" :field="field ?? null" />

  <div v-else-if="error" class="pw-state">
    <p class="pw-label">{{ notFound ? `Bib ${bib}` : 'Something tripped' }}</p>
    <h1 class="pw-display pw-state-title">{{ notFound ? 'No runner with that bib.' : 'Couldn’t load that story.' }}</h1>
    <p class="pw-body">
      {{ notFound ? 'Double-check the number on your MyChipTime result, or watch mine while you look.' : 'Give it another go in a moment.' }}
    </p>
    <div class="pw-state-actions">
      <NuxtLink :to="storyPath(MY_BIB)" class="pw-btn pw-btn-solid">Watch Tevin’s story</NuxtLink>
      <NuxtLink :to="PHILLY_HOME" class="pw-btn">Try another bib</NuxtLink>
    </div>
  </div>

  <div v-else class="pw-state" :aria-busy="status === 'pending'">
    <p class="pw-label pw-loading">Lacing up…</p>
  </div>
</template>

<style scoped>
.pw-state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
  min-height: 100dvh;
  max-width: 480px;
  margin: 0 auto;
  padding: 24px 16px;
  background: var(--pw-orange);
  color: var(--pw-ink);
}
.pw-state-title {
  font-size: clamp(44px, 13vw, 64px);
}
.pw-state-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pw-loading {
  align-self: center;
}
</style>
