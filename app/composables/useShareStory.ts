import type { PublicStory } from '#shared/philly/types'

/** Save the story poster (share sheet on phones, download elsewhere) and copy the story link. */
export function useShareStory(story: () => PublicStory) {
  const { siteUrl } = useRuntimeConfig().public
  const link = computed(() => `${siteUrl}${storyPath(story().bib)}`)
  const status = ref('')
  const saving = ref(false)

  async function saveImage() {
    saving.value = true
    status.value = ''
    try {
      const blob = await renderPoster(story(), link.value)
      const file = new File([blob], `philly-wrapped-2026-${story().bib}.png`, { type: 'image/png' })
      // Phones get the native share sheet (straight to a story); desktops just download.
      const touch = window.matchMedia('(pointer: coarse)').matches
      if (touch && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Philly Wrapped ’26' })
      } else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') status.value = 'Couldn’t make the image. Try again?'
    } finally {
      saving.value = false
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

  return { link, status, saving, saveImage, copyLink }
}
