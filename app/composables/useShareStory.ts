import { shareIntentUrl, shareText, type ShareTarget } from '#shared/philly/share'
import type { PublicStory } from '#shared/philly/types'
import type { PosterFormat } from '~/utils/phillyPoster'

interface Rendered {
  blob: Blob
  src: string
}

/**
 * Everything the share sheet does: poster images at each social size, the replay clip, links
 * to the networks, and copying the link.
 *
 * Phones only open the share sheet straight after a tap, so files are made ahead of the tap
 * that shares them: images when the sheet opens (`prepare`), the clip by its own button.
 */
export function useShareStory(story: () => PublicStory) {
  const { siteUrl } = useRuntimeConfig().public
  const link = computed(() => `${siteUrl}${storyPath(story().bib)}`)
  const text = computed(() => shareText(story()))
  const status = ref('')
  const images = shallowReactive<Partial<Record<PosterFormat, Rendered>>>({})
  const video = shallowRef<Rendered | null>(null)
  const videoProgress = ref<number | null>(null)
  const canRecord = ref(false)
  const canNativeShare = ref(false)
  onMounted(() => {
    canRecord.value = posterVideoType() != null
    canNativeShare.value = typeof navigator.share === 'function'
  })

  const pending = new Map<PosterFormat, Promise<Rendered>>()
  /** Renders a poster size once; later calls get the same image. */
  function prepare(format: PosterFormat): Promise<Rendered> {
    let p = pending.get(format)
    if (!p) {
      p = renderPoster(story(), link.value, format).then((blob) => (images[format] = { blob, src: URL.createObjectURL(blob) }))
      p.catch(() => pending.delete(format))
      pending.set(format, p)
    }
    return p
  }

  /** Share sheet on phones (straight to an Instagram story or post), download elsewhere. */
  async function deliver(file: File, src: string) {
    const touch = window.matchMedia('(pointer: coarse)').matches
    if (touch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Philly Wrapped ’26' })
        return
      } catch (error) {
        if ((error as Error).name === 'AbortError') return
        // NotAllowedError: the tap was too long ago. Fall through to a download.
      }
    }
    const a = document.createElement('a')
    a.href = src
    a.download = file.name
    a.click()
    status.value = `Saved ${file.name}`
  }

  const fileName = (suffix: string, ext: string) => `philly-wrapped-2026-${story().bib}-${suffix}.${ext}`

  async function shareImage(format: PosterFormat) {
    status.value = ''
    try {
      const { blob, src } = await prepare(format)
      await deliver(new File([blob], fileName(format, 'png'), { type: 'image/png' }), src)
    } catch {
      status.value = 'Couldn’t make the image. Try again?'
    }
  }

  async function makeVideo() {
    status.value = 'Recording the replay. Keep this tab open.'
    videoProgress.value = 0
    try {
      const blob = await recordPosterVideo(story(), link.value, 'story', (p) => (videoProgress.value = p))
      if (video.value) URL.revokeObjectURL(video.value.src)
      video.value = { blob, src: URL.createObjectURL(blob) }
      status.value = blob.type === 'video/mp4' ? 'Clip ready.' : 'Clip ready (WebM: Instagram wants MP4, so post it from your phone).'
    } catch {
      status.value = 'Couldn’t record the clip. Try again?'
    } finally {
      videoProgress.value = null
    }
  }

  async function shareVideo() {
    if (!video.value) return
    const { blob, src } = video.value
    await deliver(new File([blob], fileName('story', blob.type === 'video/mp4' ? 'mp4' : 'webm'), { type: blob.type }), src)
  }

  function shareLink(target: ShareTarget) {
    window.open(shareIntentUrl(target, { text: text.value, url: link.value }), '_blank', 'noopener,noreferrer,width=600,height=680')
  }

  async function shareNative() {
    try {
      await navigator.share({ title: 'Philly Wrapped ’26', text: text.value, url: link.value })
    } catch {
      /* dismissed */
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link.value)
      status.value = 'Link copied.'
    } catch {
      status.value = link.value
    }
  }

  onScopeDispose(() => {
    for (const img of Object.values(images)) URL.revokeObjectURL(img.src)
    if (video.value) URL.revokeObjectURL(video.value.src)
  })

  return { link, status, images, video, videoProgress, canRecord, canNativeShare, prepare, shareImage, makeVideo, shareVideo, shareLink, shareNative, copyLink }
}
