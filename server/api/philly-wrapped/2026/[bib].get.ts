import { toPublicStory } from '#shared/philly/public'
import type { PublicStory } from '#shared/philly/types'

/**
 * One runner's 2026 Philadelphia Marathon results, trimmed to what the page shows.
 * `?for=compare` drops the first name as well (Pace compare only needs the race).
 */
export default defineEventHandler(async (event): Promise<PublicStory> => {
  const bib = getRouterParam(event, 'bib') ?? ''
  if (!/^\d{1,6}$/.test(bib)) {
    throw createError({ statusCode: 400, statusMessage: 'Bib must be a number' })
  }

  const story = (await loadPhillyStories())[String(Number(bib))]
  if (!story) {
    throw createError({ statusCode: 404, statusMessage: 'No runner with that bib' })
  }

  // Results are final; let the CDN hold each runner for a day (per URL, so per query too).
  setResponseHeader(event, 'Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800')
  return toPublicStory(story, { withName: getQuery(event).for !== 'compare' })
})
