<script setup lang="ts">
/**
 * The recap at the end of a story: every card as a still on a contact sheet, plus the two
 * interactive pieces. Tapping one grows it into a full-screen view with the numbers behind it.
 */
import { gsap } from 'gsap'
import { STORY_PAUSED } from '~/composables/useStoryPlayer'
import type { FieldData, PublicStory } from '#shared/philly/types'
import type { CardDef } from './types'
import CardDetail from './CardDetail.vue'
import CardStill from './CardStill.vue'
import FinaleHeader from './FinaleHeader.vue'
import PaceCompare from './PaceCompare.vue'
import RaceReplay from './RaceReplay.vue'

const props = defineProps<{ story: PublicStory; field: FieldData | null; cards: CardDef[] }>()
defineEmits<{ replay: [] }>()

// Cards opened here play on their own clock, never the story's pause state.
provide(STORY_PAUSED, ref(false))

const motion = useLabMotion()
const open = ref<string | null>(null)
const panel = ref<HTMLElement | null>(null)
let from: DOMRect | null = null
let opener: HTMLElement | null = null
const openCard = computed(() => props.cards.find((c) => c.id === open.value) ?? null)

/** The interactive pieces, shown as extra tiles after the cards. */
const toys = [
  { id: 'replay', title: 'Race replay', blurb: 'Watch all 16,636 of you run it again', icon: 'lucide:play', tone: 'cream' },
  { id: 'compare', title: 'Pace compare', blurb: 'You vs the median, your age group, anyone', icon: 'lucide:mouse-pointer-click', tone: 'cobalt' },
] as const
const openToy = computed(() => toys.find((t) => t.id === open.value) ?? null)

async function expand(id: string, e: MouseEvent) {
  opener = e.currentTarget as HTMLElement
  from = opener.getBoundingClientRect()
  open.value = id
  document.documentElement.style.overflow = 'hidden'
  await nextTick()
  panel.value?.querySelector<HTMLElement>('.rc-close')?.focus()
  if (!motion.value || !panel.value) return
  gsap.fromTo(
    panel.value,
    { x: from.left, y: from.top, scaleX: from.width / innerWidth, scaleY: from.height / innerHeight, transformOrigin: '0 0', borderRadius: 24 },
    { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 0, duration: 0.6, ease: 'expo.inOut', clearProps: 'transform' },
  )
  gsap.from(panel.value.querySelectorAll('.rc-in'), { y: 24, opacity: 0, duration: 0.5, delay: 0.45, stagger: 0.08 })
}

function collapse() {
  const done = () => {
    open.value = null
    document.documentElement.style.overflow = ''
    opener?.focus()
  }
  if (!motion.value || !panel.value || !from) return done()
  gsap.to(panel.value, {
    x: from.left,
    y: from.top,
    scaleX: from.width / innerWidth,
    scaleY: from.height / innerHeight,
    transformOrigin: '0 0',
    borderRadius: 24,
    duration: 0.45,
    ease: 'expo.inOut',
    onComplete: done,
  })
}

onKeyStroke('Escape', () => open.value && collapse())
onBeforeUnmount(() => (document.documentElement.style.overflow = ''))
</script>

<template>
  <div class="rc">
    <FinaleHeader :story="story" @replay="$emit('replay')" />

    <h2 class="pw-label rc-title">Your recap · tap any card</h2>
    <ul class="rc-grid">
      <li v-for="(c, i) in cards" :key="c.id">
        <button type="button" class="rc-thumb" :aria-label="`Open ${c.title}`" @click="expand(c.id, $event)">
          <CardStill :component="c.component" :story="story" :field="field" />
        </button>
        <p class="rc-cap"><span>{{ String(i + 1).padStart(2, '0') }}</span> {{ c.title }}</p>
      </li>
      <li v-for="t in toys" :key="t.id">
        <button type="button" class="rc-thumb rc-toy" :data-tone="t.tone" :aria-label="`Open ${t.title}`" @click="expand(t.id, $event)">
          <span v-if="t.id === 'replay'" class="rc-toy-dots" aria-hidden="true">
            <i v-for="n in 60" :key="n" :style="{ left: `${(n * 37) % 100}%`, top: `${20 + ((n * 53) % 60)}%`, opacity: 0.3 + ((n * 7) % 7) / 10 }" />
            <b />
          </span>
          <svg v-else class="rc-toy-lines" viewBox="0 0 100 60" aria-hidden="true">
            <path d="M0,22 L15,20 30,23 45,19 60,26 75,40 100,50" />
            <path d="M0,26 L25,25 50,27 75,31 100,34" class="m" />
          </svg>
          <span class="pw-display rc-toy-title">{{ t.title }}</span>
          <span class="pw-body rc-toy-blurb">{{ t.blurb }}</span>
          <span class="pw-label rc-toy-cta"><Icon :name="t.icon" /> Play with it</span>
        </button>
        <p class="rc-cap"><span>★</span> Interactive</p>
      </li>
    </ul>

    <div v-if="open" ref="panel" class="rc-panel" role="dialog" aria-modal="true" :aria-label="openCard?.title ?? openToy?.title">
      <button type="button" class="rc-close" aria-label="Close" @click="collapse"><Icon name="lucide:x" /></button>
      <template v-if="openCard">
        <div class="rc-stage pw-cq">
          <component :is="openCard.component" :story="story" :field="field" />
        </div>
        <section class="rc-detail rc-in">
          <h3 class="pw-label">The numbers behind it</h3>
          <CardDetail :id="openCard.id" :story="story" />
        </section>
      </template>
      <div v-else class="rc-toy-stage rc-in">
        <RaceReplay v-if="open === 'replay'" :story="story" />
        <PaceCompare v-else :story="story" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.rc {
  min-height: 100dvh;
  padding-bottom: 80px;
  background: var(--pw-ink);
  color: var(--pw-cream);
}
.rc-title {
  padding: 24px 16px 12px;
  margin: 0;
  opacity: 0.7;
}
.rc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px 12px;
  margin: 0;
  padding: 0 16px;
  list-style: none;
}
@media (min-width: 700px) {
  .rc-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (min-width: 1100px) {
  .rc-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 32px 24px;
    padding: 0 48px;
  }
  .rc-title {
    padding: 32px 48px 16px;
  }
}
.rc-thumb {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: 16px;
  overflow: hidden;
  background: none;
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}
.rc-thumb:hover,
.rc-thumb:focus-visible {
  transform: translateY(-4px) rotate(-1deg);
  box-shadow: 0 16px 40px rgb(0 0 0 / 0.5);
}
.rc-cap {
  display: flex;
  gap: 8px;
  margin: 8px 2px 0;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.rc-cap span {
  color: var(--pw-orange);
}
.rc-toy {
  position: relative;
  aspect-ratio: 390 / 693;
  padding: 16px;
  background: var(--pw-cream);
  color: var(--pw-ink);
  text-align: left;
}
.rc-toy[data-tone='cobalt'] {
  background: var(--pw-cobalt);
  color: var(--pw-cream);
}
.rc-toy-lines {
  position: absolute;
  top: 22%;
  left: 0;
  width: 100%;
}
.rc-toy-lines path {
  fill: none;
  stroke: var(--pw-orange);
  stroke-width: 2.5;
  stroke-linecap: round;
}
.rc-toy-lines path.m {
  stroke: var(--pw-cream);
  stroke-dasharray: 3 3;
  stroke-width: 1.5;
}
.rc-toy-blurb {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 44px;
  font-size: 13px;
}
.rc-toy-dots {
  position: absolute;
  inset: 0;
}
.rc-toy-dots i {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--pw-ink);
}
.rc-toy-dots b {
  position: absolute;
  left: 46%;
  top: 48%;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--pw-orange);
  box-shadow: 0 0 0 4px rgb(255 90 31 / 0.3);
}
.rc-toy-title {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 96px;
  font-size: clamp(26px, 6vw, 40px);
}
.rc-toy-cta {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-size: 11px;
}

.rc-panel {
  position: fixed;
  z-index: 100;
  inset: 0;
  overflow-y: auto;
  background: var(--pw-ink);
  color: var(--pw-cream);
}
.rc-close {
  position: fixed;
  z-index: 3;
  top: 16px;
  right: 16px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: var(--pw-cream);
  color: var(--pw-ink);
  font-size: 22px;
  box-shadow: 0 0 0 2px var(--pw-ink), 0 6px 20px rgb(0 0 0 / 0.35);
  cursor: pointer;
}
.rc-stage {
  position: relative;
  height: 82dvh;
}
.rc-detail {
  padding: 24px 16px 96px;
  max-width: 960px;
  margin: 0 auto;
}
.rc-detail h3 {
  margin: 0 0 16px;
  opacity: 0.7;
}
.rc-toy-stage {
  height: 100dvh;
  padding-top: 64px;
  background: var(--pw-ink);
}
@media (min-width: 900px) {
  .rc-stage {
    height: 72dvh;
  }
  .rc-detail {
    padding: 32px 48px 96px;
  }
}
</style>
