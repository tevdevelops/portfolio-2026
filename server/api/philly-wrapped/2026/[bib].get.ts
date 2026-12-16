import type { RunnerStory } from '#shared/philly/types'

/** One runner's story from the 2026 Philadelphia Marathon. */
export default defineEventHandler(async (event): Promise<RunnerStory> => {
  const bib = getRouterParam(event, 'bib') ?? ''
  if (!/^\d{1,6}$/.test(bib)) {
    throw createError({ statusCode: 400, statusMessage: 'Bib must be a number' })
  }

  const story = (await loadPhillyStories())[String(Number(bib))]
  if (!story) {
    throw createError({ statusCode: 404, statusMessage: 'No runner with that bib' })
  }

  // Results are final; let the CDN hold each runner for a day.
  setResponseHeader(event, 'Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800')
  return story
})
