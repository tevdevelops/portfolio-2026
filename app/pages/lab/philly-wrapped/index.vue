<script setup lang="ts">
import { gsap } from 'gsap'
import { parseBibInput } from '#shared/philly/input'

definePageMeta({ layout: 'lab' })
useSiteSeo({
  title: 'Philly Wrapped ’26',
  description: 'Ran the 2026 Philadelphia Marathon? Drop in your bib and get your race back as a Wrapped-style story.',
})

const input = ref('')
const error = ref('')
const root = ref<HTMLElement | null>(null)
const motion = useLabMotion()

async function submit() {
  const bib = parseBibInput(input.value)
  if (!bib) {
    error.value = 'That doesn’t look like a bib number or a MyChipTime result link.'
    return
  }
  error.value = ''
  await navigateTo(storyPath(bib))
}

let ctx: gsap.Context | null = null
onMounted(() => {
  if (!motion.value || !root.value) return
  ctx = gsap.context(() => {
    gsap.from('.land-reveal', { y: 20, opacity: 0, duration: 0.6, stagger: 0.1 })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <div ref="root" class="land">
    <div class="land-inner">
      <p class="pw-label land-reveal">Philadelphia Marathon · 2026</p>
      <h1 class="pw-display land-title">
        <span class="land-word">Philly</span>
        <span class="land-word">Wrapped</span>
      </h1>
      <p class="pw-body land-reveal">Your 26.2, played back as a story: finish time, race shape, the people you passed, and the runner you turned out to be.</p>

      <NuxtLink :to="storyPath(MY_BIB)" class="pw-btn pw-btn-solid land-cta land-reveal">
        <Icon name="lucide:play" /> Watch mine
      </NuxtLink>

      <form class="land-form land-reveal" novalidate @submit.prevent="submit">
        <label for="bib" class="pw-label">Ran it too? Your bib or MyChipTime link</label>
        <div class="land-row">
          <input
            id="bib"
            v-model="input"
            class="land-input"
            inputmode="numeric"
            autocomplete="off"
            placeholder="e.g. 21928"
            :aria-invalid="!!error"
            aria-describedby="bib-error"
          >
          <button type="submit" class="pw-btn">Go</button>
        </div>
        <p id="bib-error" class="land-error" role="alert">{{ error }}</p>
      </form>
    </div>

    <footer class="land-foot">
      <NuxtLink to="/">← tevdevelops</NuxtLink>
      <span>Results from public MyChipTime data. Not affiliated with the race.</span>
    </footer>
  </div>
</template>

<style scoped>
.land {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  padding: 32px 16px 16px;
  background: var(--pw-orange);
  color: var(--pw-ink);
}
.land-inner {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 100%;
  max-width: 560px;
  margin: auto;
}
.land-title {
  font-size: clamp(56px, 18vw, 132px);
  margin: 0;
}
.land-word {
  display: block;
}
.land-word:last-child {
  color: var(--pw-cream);
  -webkit-text-stroke: 2px var(--pw-ink);
}
.land-cta {
  align-self: flex-start;
  min-height: 56px;
  padding: 0 28px;
  font-size: 15px;
}
.land-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
}
.land-row {
  display: flex;
  gap: 8px;
}
.land-input {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  padding: 0 16px;
  border: 2px solid var(--pw-ink);
  border-radius: 999px;
  background: var(--pw-cream);
  color: var(--pw-ink);
  font-family: var(--font-mono);
  font-size: 16px;
}
.land-error {
  min-height: 1.2em;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
}
.land-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  max-width: 560px;
  width: 100%;
  margin: 32px auto 0;
  font-family: var(--font-mono);
  font-size: 11px;
  opacity: 0.75;
}
.land-foot a {
  color: inherit;
}
</style>
