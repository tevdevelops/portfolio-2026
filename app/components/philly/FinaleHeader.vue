<script setup lang="ts">
// Recap header: who and how fast, plus share, replay and start over.
import { formatClock } from '#shared/philly/time'
import type { PublicStory } from '#shared/philly/types'
import ShareSheet from './ShareSheet.vue'

defineProps<{ story: PublicStory; tone?: 'light' | 'dark' }>()
defineEmits<{ replay: [] }>()
const sheet = ref<{ open: () => void } | null>(null)
</script>

<template>
  <header class="fh" :data-tone="tone ?? 'dark'">
    <div class="fh-id">
      <p class="pw-label">{{ story.firstName || 'Runner' }} · Philly ’26 · Bib {{ story.bib }}</p>
      <p class="pw-display pw-num fh-time">{{ formatClock(story.chipSeconds ?? 0) }}</p>
    </div>
    <div class="fh-actions">
      <button type="button" class="pw-btn pw-btn-solid" aria-haspopup="dialog" @click="sheet?.open()">
        <Icon name="lucide:share-2" /> Share
      </button>
      <button type="button" class="pw-btn" @click="$emit('replay')"><Icon name="lucide:rotate-ccw" /> Watch again</button>
      <NuxtLink :to="PHILLY_HOME" class="pw-btn">Another runner</NuxtLink>
    </div>
    <ShareSheet ref="sheet" :story="story" />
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
@media (min-width: 900px) {
  .fh {
    padding: 40px 48px 8px;
  }
}
</style>
