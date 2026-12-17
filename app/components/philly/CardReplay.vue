<script setup lang="ts">
/**
 * The race replay as a story card: it runs on its own until the runner crosses the line,
 * and touching it hands the viewer the controls (Story pauses the timer).
 */
import type { PublicStory } from '#shared/philly/types'
import RaceReplay from './RaceReplay.vue'

defineProps<{ story: PublicStory }>()
defineEmits<{ next: [] }>()

/** Seconds into the card that the runner crosses the line. */
const FINISH_AT = 9
</script>

<template>
  <div class="replay">
    <div class="replay-head">
      <h2 class="pw-display replay-title">Run it again,<br>with everyone.</h2>
      <button type="button" class="pw-btn replay-next" @click="$emit('next')">
        Next <Icon name="lucide:arrow-right" />
      </button>
    </div>
    <RaceReplay class="replay-toy" :story="story" :auto-run="FINISH_AT" />
  </div>
</template>

<style scoped>
.replay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 72px 16px 36px;
  background: var(--pw-ink);
  color: var(--pw-cream);
}
.replay-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}
.replay-title {
  margin: 0;
  font-size: clamp(26px, 8cqi, 44px);
}
.replay-next {
  flex: none;
  min-height: 40px;
  font-size: 12px;
}
.replay-toy {
  flex: 1;
  min-height: 0;
}
@container card (min-width: 720px) {
  .replay {
    padding: 88px clamp(32px, 4cqi, 64px) 44px;
  }
  .replay-title br {
    display: none;
  }
}
</style>
