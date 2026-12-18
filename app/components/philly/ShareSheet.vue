<script setup lang="ts">
/**
 * Share sheet: the replay poster at Instagram Story, Post and Square sizes, a recorded replay
 * clip, and links to the networks. A native <dialog>, so focus, Escape and the backdrop are free.
 */
import { gsap } from 'gsap'
import type { ShareTarget } from '#shared/philly/share'
import type { PublicStory } from '#shared/philly/types'
import type { PosterFormat } from '~/utils/phillyPoster'

const props = defineProps<{ story: PublicStory }>()
const share = useShareStory(() => props.story)
const { images, video, videoProgress, canRecord, canNativeShare, status } = share
const motion = useLabMotion()

type Tab = PosterFormat | 'clip'
const tabs = computed(() => {
  const all: { id: Tab; label: string; hint: string }[] = [
    { id: 'story', label: 'Story', hint: 'Instagram Story · 9:16' },
    { id: 'post', label: 'Post', hint: 'Instagram Post · 4:5' },
    { id: 'square', label: 'Square', hint: 'Feeds · 1:1' },
  ]
  if (canRecord.value) all.push({ id: 'clip', label: 'Clip', hint: 'Replay video for Stories & Reels · 9s' })
  return all
})
const tab = ref<Tab>('story')
const current = computed(() => tabs.value.find((t) => t.id === tab.value)!)
const previewFormat = computed<PosterFormat>(() => (tab.value === 'clip' ? 'story' : tab.value))

const links: { id: ShareTarget; label: string; icon?: string }[] = [
  { id: 'x', label: 'X' },
  { id: 'threads', label: 'Threads', icon: 'lucide:at-sign' },
  { id: 'bluesky', label: 'Bluesky' },
  { id: 'whatsapp', label: 'WhatsApp', icon: 'lucide:message-circle' },
  { id: 'facebook', label: 'Facebook', icon: 'lucide:facebook' },
  { id: 'linkedin', label: 'LinkedIn', icon: 'lucide:linkedin' },
]

// Phones share straight to an app; elsewhere the button saves the file.
const touch = ref(false)
onMounted(() => (touch.value = window.matchMedia('(pointer: coarse)').matches))
const verb = computed(() => (touch.value ? 'Share' : 'Save'))

const dialog = ref<HTMLDialogElement | null>(null)
let opener: HTMLElement | null = null

async function open() {
  opener = document.activeElement as HTMLElement | null
  status.value = ''
  dialog.value?.showModal()
  if (motion.value && dialog.value) {
    gsap.from(dialog.value, { y: 40, opacity: 0, duration: 0.45, ease: 'expo.out', clearProps: 'all' })
  }
  // Render every size now, so the share tap can open the share sheet straight away.
  for (const f of ['story', 'post', 'square'] as const) await share.prepare(f).catch(() => {})
}

function close() {
  dialog.value?.close()
}

defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="ss" aria-labelledby="ss-title" @close="opener?.focus()" @click.self="close">
    <div class="ss-body">
      <header class="ss-head">
        <h2 id="ss-title" class="pw-display ss-title">Share your race</h2>
        <button type="button" class="ss-close" aria-label="Close" @click="close"><Icon name="lucide:x" /></button>
      </header>

      <div class="ss-tabs" role="radiogroup" aria-label="Format">
        <button
          v-for="t in tabs"
          :key="t.id"
          type="button"
          role="radio"
          class="ss-tab"
          :aria-checked="tab === t.id"
          @click="tab = t.id"
        >
          {{ t.label }}
        </button>
      </div>

      <figure class="ss-preview" :data-format="previewFormat">
        <video
          v-if="tab === 'clip' && video"
          :src="video.src"
          autoplay
          loop
          muted
          playsinline
          aria-label="Replay clip preview"
        />
        <img v-else-if="images[previewFormat]" :src="images[previewFormat]!.src" :alt="`Share poster, ${current.hint}`">
        <p v-else class="pw-label ss-wait">Drawing 16,636 runners…</p>
        <div v-if="videoProgress != null" class="ss-progress" :style="{ '--p': videoProgress }" aria-hidden="true" />
      </figure>
      <p class="pw-label ss-hint">{{ current.hint }}</p>

      <div class="ss-primary">
        <template v-if="tab === 'clip'">
          <button v-if="!video || videoProgress != null" type="button" class="pw-btn pw-btn-solid" :disabled="videoProgress != null" @click="share.makeVideo">
            <Icon name="lucide:film" />
            {{ videoProgress != null ? `Recording… ${Math.round(videoProgress * 100)}%` : 'Make the clip' }}
          </button>
          <template v-else>
            <button type="button" class="pw-btn pw-btn-solid" @click="share.shareVideo"><Icon name="lucide:instagram" /> {{ verb }} clip</button>
            <button type="button" class="pw-btn" @click="share.makeVideo"><Icon name="lucide:rotate-ccw" /> Record again</button>
          </template>
        </template>
        <button v-else type="button" class="pw-btn pw-btn-solid" :disabled="!images[previewFormat]" @click="share.shareImage(previewFormat)">
          <Icon :name="tab === 'square' ? 'lucide:image' : 'lucide:instagram'" /> {{ verb }} {{ tab === 'square' ? 'image' : `for Instagram ${current.label}` }}
        </button>
      </div>
      <p v-if="touch && tab !== 'square'" class="ss-note">Pick Instagram in the share sheet, then {{ tab === 'post' ? 'Feed' : 'Stories' }}.</p>

      <h3 class="pw-label ss-sub">Or share the link</h3>
      <div class="ss-links">
        <button v-for="l in links" :key="l.id" type="button" class="pw-btn" @click="share.shareLink(l.id)">
          <Icon v-if="l.icon" :name="l.icon" /> {{ l.label }}
        </button>
        <button type="button" class="pw-btn" @click="share.copyLink"><Icon name="lucide:link" /> Copy link</button>
        <button v-if="canNativeShare" type="button" class="pw-btn" @click="share.shareNative"><Icon name="lucide:share-2" /> More…</button>
      </div>

      <p class="ss-status" role="status">{{ status }}</p>
    </div>
  </dialog>
</template>

<style scoped>
.ss {
  width: min(560px, 100vw);
  max-width: 100vw;
  max-height: 100dvh;
  margin: auto auto 0;
  padding: 0;
  border: 0;
  border-radius: 24px 24px 0 0;
  overflow-y: auto;
  background: #0b0b0d;
  color: var(--pw-cream);
}
.ss::backdrop {
  background: rgb(0 0 0 / 0.7);
  backdrop-filter: blur(6px);
}
.ss-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
}
.ss-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ss-title {
  font-size: 32px;
  margin: 0;
}
.ss-close {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: rgb(246 240 228 / 0.1);
  color: inherit;
  font-size: 20px;
}
.ss-tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgb(246 240 228 / 0.08);
}
.ss-tab {
  flex: 1;
  min-height: 40px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-family: var(--font-mono);
  font-size: 13px;
  text-transform: uppercase;
}
.ss-tab[aria-checked='true'] {
  background: var(--pw-orange);
  color: var(--pw-ink);
}
.ss-preview {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: min(46dvh, 440px);
  margin: 0;
}
.ss-preview img,
.ss-preview video {
  height: 100%;
  max-width: 100%;
  object-fit: contain;
  border-radius: 12px;
  box-shadow: 0 0 0 1px rgb(246 240 228 / 0.15), 0 20px 60px rgb(255 90 31 / 0.15);
}
.ss-wait {
  opacity: 0.6;
}
.ss-progress {
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: linear-gradient(to right, var(--pw-orange) calc(var(--p) * 100%), transparent 0);
}
.ss-hint {
  margin: 0;
  text-align: center;
  opacity: 0.6;
}
.ss-primary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ss-primary .pw-btn {
  flex: 1;
}
.ss-primary .pw-btn-solid {
  background: var(--pw-orange);
  border-color: var(--pw-orange);
  color: var(--pw-ink);
}
.ss-note {
  margin: -4px 0 0;
  font-size: 13px;
  opacity: 0.7;
  text-align: center;
}
.ss-sub {
  margin: 8px 0 0;
  opacity: 0.6;
}
.ss-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ss-links .pw-btn {
  min-height: 40px;
  font-size: 12px;
}
.ss-status {
  min-height: 1em;
  margin: 0;
  font-family: var(--font-mono);
  font-size: 12px;
}
@media (min-width: 640px) {
  .ss {
    margin: auto;
    border-radius: 24px;
  }
  .ss-body {
    padding: 24px;
  }
}
</style>
