<script setup lang="ts">
import { PERSONAS } from '#shared/philly/persona'
import type { FieldData, PublicStory } from '#shared/philly/types'

const props = defineProps<{ story: PublicStory; field: FieldData | null }>()
const root = ref<HTMLElement | null>(null)

const persona = computed(() => PERSONAS[props.story.persona!])
const words = computed(() => persona.value.name.split(' ').map((w) => [...w]))
const share = computed(() => {
  const count = props.field?.personaCounts[props.story.persona!]
  return count ? (count / props.story.totals.finishers) * 100 : null
})

useCardTimeline(root, (tl, q) => {
  tl.from(q('.pw-label'), { y: 16, opacity: 0, duration: 0.5 })
    .from(q('.persona-char'), { yPercent: 120, '--wdth': 50, duration: 0.8, stagger: 0.04, ease: 'expo.out' }, 0.3)
    .to(q('.persona-char'), { '--wdth': 150, duration: 0.5, stagger: { each: 0.04, yoyo: true, repeat: 1 }, ease: 'sine.inOut' }, 1.2)
    .from(q('.persona-foot > *'), { y: 16, opacity: 0, duration: 0.5, stagger: 0.2 }, 1.6)
})
</script>

<template>
  <div ref="root" class="pw-card" style="--bg: var(--pw-ink); --fg: var(--pw-cream)">
    <p class="pw-label">Your marathon personality</p>
    <h2 class="pw-display persona-name" :aria-label="persona.name">
      <span v-for="(word, w) in words" :key="w" class="persona-word" aria-hidden="true">
        <span v-for="(ch, c) in word" :key="c" class="persona-char">{{ ch }}</span>
      </span>
    </h2>
    <div class="persona-foot">
      <p class="pw-body persona-line">{{ persona.line }}</p>
      <p v-if="share" class="pw-label persona-share">
        {{ share < 1 ? share.toFixed(1) : Math.round(share) }}% of finishers got this one too
      </p>
    </div>
  </div>
</template>

<style scoped>
.persona-name {
  font-size: clamp(56px, 18cqi, calc(92px * var(--k, 1)));
  color: var(--pw-orange);
}
.persona-word {
  display: block;
  overflow: hidden;
  padding-bottom: 0.04em;
}
.persona-char {
  display: inline-block;
  font-variation-settings: 'wdth' var(--wdth), 'wght' var(--wght);
}
.persona-foot {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.persona-line {
  font-size: 22px;
}
.persona-share {
  opacity: 0.7;
}
</style>
