<script setup lang="ts">
import type { FieldData, PublicStory } from '#shared/philly/types'
import { STORY_PAUSED } from '~/composables/useStoryPlayer'
import type { CardDef } from './types'
import CardIntro from './CardIntro.vue'
import CardFinish from './CardFinish.vue'
import CardField from './CardField.vue'
import CardReplay from './CardReplay.vue'
import CardShape from './CardShape.vue'
import CardMove from './CardMove.vue'
import CardPlaces from './CardPlaces.vue'
import CardPersona from './CardPersona.vue'
import CardDnf from './CardDnf.vue'
import Finale from './Finale.vue'

const props = defineProps<{ story: PublicStory; field: FieldData | null }>()

const cards = computed<CardDef[]>(() => {
  const s = props.story
  if (!s.finished) {
    return [
      { id: 'intro', title: 'Hey', component: CardIntro, motion: 2.5 },
      { id: 'dnf', title: 'Not this time', component: CardDnf, motion: Infinity },
    ]
  }
  return [
    { id: 'intro', title: 'Hey', component: CardIntro, motion: 2.5 },
    { id: 'finish', title: 'Finish time', component: CardFinish, motion: 3.5 },
    { id: 'field', title: 'The field', component: CardField, motion: 7 },
    // Right after the field, so the dots that just landed get up and run.
    { id: 'replay', title: 'Race replay', component: CardReplay, motion: 0, interactive: { seconds: 15 } },
    { id: 'shape', title: 'Race shape', component: CardShape, motion: 3.5, light: true },
    ...(s.biggestMove ? [{ id: 'move', title: 'Biggest move', component: CardMove, motion: 3 }] : []),
    { id: 'places', title: 'Standings', component: CardPlaces, motion: 2.5 },
    ...(s.persona ? [{ id: 'persona', title: 'Personality', component: CardPersona, motion: 2.5 }] : []),
  ]
})

// Finished runners end on the recap; DNF stories end on their last card.
const mode = ref<'story' | 'finale'>('story')

const { index, progress, paused, manualPause, holding, go, next, prev, setDuration } = useStoryPlayer(
  computed(() => cards.value.length),
  computed(() => mode.value === 'story'),
  () => {
    if (props.story.finished) mode.value = 'finale'
  },
)
provide(STORY_PAUSED, paused)

const current = computed(() => cards.value[index.value]!)
/** The recap shows stills, so interactive cards stay out of it (it has its own replay tile). */
const recapCards = computed(() => cards.value.filter((c) => !c.interactive))

// Start the replay download early so its card is ready when the story gets there.
onMounted(() => {
  if (props.story.finished) loadReplayData().catch(() => {})
})

/**
 * Touching an interactive card hands over control: the story pauses until the viewer
 * moves on, so the card doesn't slide away mid-play.
 */
let handedOver = false
function onSlideInteract(e: Event) {
  if (!current.value.interactive || !isInteractive(e.target)) return
  handedOver = true
  manualPause.value = true
}
watch(index, () => {
  if (handedOver) manualPause.value = false
  handedOver = false
})

/** Reading time: the entrance plus ~200 words a minute, kept between 6 and 18 seconds. */
const SECONDS_PER_WORD = 0.3
const slide = ref<HTMLElement | null>(null)
watch(
  [index, mode],
  async () => {
    if (mode.value !== 'story') return
    const i = index.value
    const card = cards.value[i]!
    if (card.interactive) return setDuration(i, card.interactive.seconds * 1000)
    if (!Number.isFinite(card.motion)) return setDuration(i, Infinity)
    await nextTick()
    const words = (slide.value?.innerText ?? '').split(/\s+/).filter(Boolean).length
    const seconds = Math.min(18, Math.max(6, card.motion + words * SECONDS_PER_WORD))
    setDuration(i, seconds * 1000)
  },
  { immediate: true },
)

function replay() {
  mode.value = 'story'
  go(0)
  manualPause.value = false
}

// Tap the left third to go back, anywhere else to go forward; press and hold to pause.
const HOLD_MS = 220
let holdTimer: ReturnType<typeof setTimeout> | undefined
let pressed = false

function isInteractive(target: EventTarget | null) {
  return target instanceof Element && !!target.closest('a, button, input, label, [data-no-tap]')
}

function onPointerDown(e: PointerEvent) {
  if (isInteractive(e.target) || e.button !== 0) return
  pressed = true
  holdTimer = setTimeout(() => (holding.value = true), HOLD_MS)
}

function onPointerUp(e: PointerEvent) {
  if (!pressed) return
  pressed = false
  clearTimeout(holdTimer)
  if (holding.value) {
    holding.value = false
    return
  }
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  if (e.clientX - rect.left < rect.width / 3) prev()
  else next()
}

function onPointerCancel() {
  pressed = false
  clearTimeout(holdTimer)
  holding.value = false
}

useEventListener('keydown', (e: KeyboardEvent) => {
  if (mode.value !== 'story' || e.target instanceof HTMLInputElement) return
  if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
  else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    manualPause.value = !manualPause.value
  }
})
</script>

<template>
  <section
    v-if="mode === 'story'"
    class="pw-story"
    :data-tone="current.light ? 'light' : 'dark'"
    aria-roledescription="carousel"
    :aria-label="`${story.firstName || 'Runner'}'s Philadelphia Marathon 2026`"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @pointerleave="onPointerCancel"
    @contextmenu.prevent
  >
    <div class="pw-bars" aria-hidden="true">
      <span v-for="(card, i) in cards" :key="card.id" class="pw-bar">
        <i :style="{ transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})` }" />
      </span>
    </div>

    <div class="pw-chrome">
      <span class="pw-tag">Philly Wrapped ’26</span>
      <div class="pw-controls">
        <button
          type="button"
          class="pw-icon-btn"
          :aria-label="manualPause ? 'Play story' : 'Pause story'"
          :aria-pressed="manualPause"
          @click="manualPause = !manualPause"
        >
          <Icon :name="manualPause ? 'lucide:play' : 'lucide:pause'" />
        </button>
        <button v-if="story.finished" type="button" class="pw-icon-btn" aria-label="Skip to recap" @click="mode = 'finale'">
          <Icon name="lucide:layout-grid" />
        </button>
        <NuxtLink :to="PHILLY_HOME" class="pw-icon-btn" aria-label="Close story">
          <Icon name="lucide:x" />
        </NuxtLink>
      </div>
    </div>

    <Transition name="pw-card">
      <div
        :key="current.id"
        ref="slide"
        class="pw-slide pw-cq"
        role="group"
        aria-roledescription="slide"
        :aria-label="`${index + 1} of ${cards.length}`"
        @pointerdown="onSlideInteract"
        @focusin="onSlideInteract"
      >
        <component :is="current.component" :story="story" :field="field" v-on="current.interactive ? { next } : {}" />
      </div>
    </Transition>

    <p class="pw-hint" aria-hidden="true">{{ current.interactive ? 'Tap a dot · drag the clock' : 'Tap → · Hold to pause' }}</p>
  </section>

  <Finale v-else :story="story" :field="field" :cards="recapCards" @replay="replay" />
</template>

<style>
.pw-story {
  position: relative;
  height: 100dvh;
  max-width: 480px;
  margin: 0 auto;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
  background: var(--pw-ink);
  font-family: var(--pw-display);
  --chrome: #fff;
}
.pw-story[data-tone='light'] {
  --chrome: var(--pw-ink);
}
@media (min-width: 520px) and (max-width: 899px) {
  .pw-story {
    height: min(100dvh - 32px, 860px);
    top: 16px;
    border-radius: 20px;
  }
}
/* Big screens get the whole viewport; cards switch to their wide compositions. */
@media (min-width: 900px) {
  .pw-story {
    max-width: none;
  }
  .pw-bars {
    inset: 16px 32px auto;
  }
  .pw-chrome {
    inset: 30px 24px auto 32px;
  }
}

.pw-bars {
  position: absolute;
  z-index: 20;
  inset: 10px 12px auto;
  display: flex;
  gap: 4px;
}
.pw-bar {
  flex: 1;
  height: 3px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--chrome) 30%, transparent);
  overflow: hidden;
}
.pw-bar i {
  display: block;
  height: 100%;
  background: var(--chrome);
  transform-origin: left;
}

.pw-chrome {
  position: absolute;
  z-index: 20;
  inset: 22px 12px auto 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.pw-tag {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--chrome);
}
.pw-controls {
  display: flex;
  gap: 2px;
}
.pw-icon-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--chrome);
  font-size: 20px;
  cursor: pointer;
}

.pw-slide {
  position: absolute;
  inset: 0;
}

.pw-card-enter-active,
.pw-card-leave-active {
  transition: opacity 0.35s ease;
}
.pw-card-enter-from,
.pw-card-leave-to {
  opacity: 0;
}

.pw-hint {
  position: absolute;
  z-index: 20;
  bottom: 12px;
  width: 100%;
  text-align: center;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--chrome);
  opacity: 0.5;
}

/*
 * Cards size themselves to their container (.pw-cq), not the viewport, so one card
 * works as a story slide, a finale thumbnail or an expanded view.
 */
.pw-cq {
  container: card / size;
}

/* Shared card styles. Each card sets --bg and --fg. */
.pw-card {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
  padding: 88px 24px 56px;
  background: var(--bg);
  color: var(--fg);
  overflow: hidden;
}

/*
 * Wide composition: words on the left, the card's visual (.pw-visual) on the right.
 * Cards without a visual just get more room and a bigger scale.
 */
@container card (min-width: 720px) {
  .pw-card {
    --k: 1.3;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    grid-auto-rows: min-content;
    align-content: center;
    column-gap: clamp(40px, 6cqi, 96px);
    row-gap: 20px;
    padding: 104px clamp(40px, 7cqi, 120px) 72px;
  }
  .pw-card > * {
    grid-column: 1;
  }
  /* No visual: the words take the full width. */
  .pw-card:not(:has(> .pw-visual)) > * {
    grid-column: 1 / -1;
  }
  .pw-card > .pw-visual {
    grid-column: 2;
    grid-row: 1 / span 8;
    align-self: center;
  }
  .pw-card .pw-body {
    font-size: 21px;
  }
}
</style>
