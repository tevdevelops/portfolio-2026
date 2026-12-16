import { gsap } from 'gsap'
import type { Ref } from 'vue'
import { STORY_PAUSED, STORY_STATIC } from './useStoryPlayer'

/**
 * False when the viewer prefers reduced motion or the card is a finale still;
 * cards then render in their final state.
 */
export function useLabMotion() {
  const preference = usePreferredReducedMotion()
  const still = inject(STORY_STATIC, false)
  return computed(() => !still && preference.value !== 'reduce')
}

/**
 * Plays a card's entrance once it mounts and cleans up after it. The timeline pauses
 * with the story. `build` only adds motion: every element's resting CSS is its final
 * state, so skipping the timeline (reduced motion) still shows the whole card.
 */
export function useCardTimeline(
  root: Ref<HTMLElement | null>,
  build: (tl: gsap.core.Timeline, q: (selector: string) => Element[]) => void,
) {
  const motion = useLabMotion()
  const paused = inject(STORY_PAUSED, ref(false))
  let ctx: gsap.Context | null = null
  let tl: gsap.core.Timeline | null = null

  onMounted(() => {
    if (!motion.value || !root.value) return
    const el = root.value
    ctx = gsap.context(() => {
      tl = gsap.timeline({ paused: paused.value })
      build(tl, gsap.utils.selector(el))
    }, el)
  })

  watch(paused, (p) => (p ? tl?.pause() : tl?.resume()))
  onBeforeUnmount(() => ctx?.revert())
}

/** Tweens a number from 0 and hands each frame's value to `render`. */
export function countUp(
  tl: gsap.core.Timeline,
  to: number,
  render: (value: number) => void,
  vars: gsap.TweenVars = {},
  position?: gsap.Position,
) {
  const state = { v: 0 }
  render(0)
  tl.to(state, { v: to, duration: 1.6, ease: 'expo.out', ...vars, onUpdate: () => render(state.v), onComplete: () => render(to) }, position)
}
