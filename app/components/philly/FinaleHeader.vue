<script setup lang="ts">
// Recap header: who and how fast, plus save, share, replay and start over.
import { formatClock } from '#shared/philly/time'
import type { RunnerStory } from '#shared/philly/types'

const props = defineProps<{ story: RunnerStory; tone?: 'light' | 'dark' }>()
defineEmits<{ replay: [] }>()
const { status, saving, saveImage, copyLink } = useShareStory(() => props.story)
</script>

<template>
  <header class="fh" :data-tone="tone ?? 'dark'">
    <div class="fh-id">
      <p class="pw-label">{{ story.firstName || 'Runner' }} · Philly ’26 · Bib {{ story.bib }}</p>
      <p class="pw-display pw-num fh-time">{{ formatClock(story.chipSeconds ?? 0) }}</p>
    </div>
    <div class="fh-actions">
      <button type="button" class="pw-btn pw-btn-solid" :disabled="saving" @click="saveImage">
        <Icon name="lucide:download" /> {{ saving ? 'Rendering…' : 'Save image' }}
      </button>
      <button type="button" class="pw-btn" @click="copyLink"><Icon name="lucide:link" /> Copy link</button>
      <button type="button" class="pw-btn" @click="$emit('replay')"><Icon name="lucide:rotate-ccw" /> Watch again</button>
      <NuxtLink :to="PHILLY_HOME" class="pw-btn">Another runner</NuxtLink>
    </div>
    <p class="fh-status" role="status">{{ status }}</p>
  </header>
</template>

<style scoped>
.fh {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 16px 24px;
  padding: 28px 16px 8px;
}
.fh-time {
  font-size: clamp(48px, 11vw, 96px);
  margin-top: 6px;
}
.fh-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.fh-actions .pw-btn {
  min-height: 40px;
  font-size: 12px;
}
.fh[data-tone='dark'] .pw-btn-solid {
  background: var(--pw-orange);
  border-color: var(--pw-orange);
  color: var(--pw-ink);
}
.fh-status {
  flex-basis: 100%;
  min-height: 1em;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
}
@media (min-width: 900px) {
  .fh {
    padding: 40px 48px 8px;
  }
}
</style>
