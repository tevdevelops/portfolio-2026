import type { InjectionKey, Ref } from 'vue'

/** Whether the story is paused, so a card can freeze its own animation. */
export const STORY_PAUSED: InjectionKey<Ref<boolean>> = Symbol('storyPaused')
/** True when a card renders as a still (finale thumbnails): no entrance motion, no canvas. */
export const STORY_STATIC: InjectionKey<boolean> = Symbol('storyStatic')

/**
 * Wrapped-style playback. Each card's duration is set once it has mounted and been
 * measured (see Story.vue); until then its bar holds at zero. Advancing past the
 * last card calls `onEnd`. Nothing advances while `active` is false (e.g. on the recap).
 */
export function useStoryPlayer(count: Ref<number>, active: Ref<boolean>, onEnd: () => void) {
  const index = ref(0)
  const progress = ref(0)
  const durations = ref<(number | null)[]>([])
  const manualPause = ref(false)
  const holding = ref(false)
  const visibility = useDocumentVisibility()
  const paused = computed(() => manualPause.value || holding.value || visibility.value === 'hidden')

  function go(i: number) {
    index.value = Math.max(0, Math.min(count.value - 1, i))
    progress.value = 0
  }

  function next() {
    if (index.value < count.value - 1) go(index.value + 1)
    else onEnd()
  }

  function prev() {
    go(index.value - 1)
  }

  function setDuration(i: number, ms: number) {
    durations.value[i] = ms
  }

  watch(
    count,
    (n) => {
      durations.value = Array.from({ length: n }, () => null)
      go(0)
    },
    { immediate: true },
  )

  // Leaving the story drops any pause or hold, so nothing comes back frozen.
  watch(active, (on) => {
    if (!on) {
      manualPause.value = false
      holding.value = false
    }
  })

  useRafFn(({ delta }) => {
    if (!active.value || paused.value) return
    const duration = durations.value[index.value]
    if (duration == null || !Number.isFinite(duration)) return
    progress.value = Math.min(1, progress.value + delta / duration)
    if (progress.value >= 1) next()
  })

  return { index, progress, paused, manualPause, holding, go, next, prev, setDuration }
}
