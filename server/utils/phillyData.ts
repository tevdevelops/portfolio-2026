import { readFile } from 'node:fs/promises'
import { get } from '@vercel/blob'
import type { RunnerStory } from '#shared/philly/types'

export const PHILLY_YEAR = 2026
const BLOB_PATHNAME = `philly-wrapped/${PHILLY_YEAR}.json`
const LOCAL_PATH = `data/philly-${PHILLY_YEAR}.json`

let cache: Promise<Record<string, RunnerStory>> | null = null

/**
 * The full field, loaded once per server instance. Production reads the private
 * Vercel Blob; local dev without a token reads the file written by scripts/philly/build.ts.
 * Production without Blob credentials fails loudly rather than looking for a file that
 * was never deployed.
 */
export function loadPhillyStories(): Promise<Record<string, RunnerStory>> {
  cache ??= load().catch((error) => {
    cache = null
    throw error
  })
  return cache
}

async function load(): Promise<Record<string, RunnerStory>> {
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    if (import.meta.dev) return JSON.parse(await readFile(LOCAL_PATH, 'utf8'))
    throw new Error('Philly Wrapped: BLOB_READ_WRITE_TOKEN is not set, so the runner data cannot be loaded')
  }
  const result = await get(BLOB_PATHNAME, { access: 'private' })
  if (!result) throw new Error(`Blob ${BLOB_PATHNAME} not found`)
  return JSON.parse(await new Response(result.stream).text())
}
