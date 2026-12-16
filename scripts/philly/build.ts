/**
 * One-time build of the Philly Wrapped dataset from MyChipTime's public results.
 *
 *   node scripts/philly/build.ts                 # fetch the field (~76 MB) and build
 *   node scripts/philly/build.ts --html all.html # build from a saved copy
 *   node scripts/philly/build.ts --upload        # also upload to Vercel Blob (needs BLOB_READ_WRITE_TOKEN)
 *
 * Writes:
 *   data/philly-2026.json                         full records keyed by bib (gitignored; holds names)
 *   public/lab-assets/philly-wrapped/field-2026.json     anonymous finish times for the dot field
 *   public/lab-assets/philly-wrapped/replay-2026.json    anonymous splits for Race replay
 *   public/lab-assets/philly-wrapped/medians-2026.json   median paces for Pace compare
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { put } from '@vercel/blob'
import { PERSONAS, type PersonaId } from '../../shared/philly/persona.ts'
import { buildStories } from '../../shared/philly/stats.ts'
import { buildToyData } from '../../shared/philly/toys.ts'
import { formatClock } from '../../shared/philly/time.ts'
import type { RunnerStory } from '../../shared/philly/types.ts'
import { parseResultsHtml } from './parse.ts'

const YEAR = 2026
const EVENT_ID = 17626
const SOURCE = `https://www.mychiptime.com/searchResultGen.php?eID=${EVENT_ID}&showExtra=1&showall=1`
export const BLOB_PATHNAME = `philly-wrapped/${YEAR}.json`

const { values } = parseArgs({
  options: { html: { type: 'string' }, upload: { type: 'boolean', default: false } },
})

async function loadHtml(): Promise<string> {
  if (values.html) return readFile(values.html, 'utf8')
  console.log(`Fetching ${SOURCE}`)
  const res = await fetch(SOURCE)
  if (!res.ok) throw new Error(`MyChipTime responded ${res.status}`)
  return res.text()
}

const raw = parseResultsHtml(await loadHtml())
const { stories, field } = buildStories(raw, YEAR)
const byBib = Object.fromEntries(stories.map((s) => [s.bib, s])) as Record<number, RunnerStory>

await mkdir('data', { recursive: true })
await mkdir('public/lab-assets/philly-wrapped', { recursive: true })
const full = JSON.stringify(byBib)
await writeFile(`data/philly-${YEAR}.json`, full)
await writeFile(`public/lab-assets/philly-wrapped/field-${YEAR}.json`, JSON.stringify(field))
const { replay, medians } = buildToyData(stories)
await writeFile(`public/lab-assets/philly-wrapped/replay-${YEAR}.json`, JSON.stringify(replay))
await writeFile(`public/lab-assets/philly-wrapped/medians-${YEAR}.json`, JSON.stringify(medians))

const finishers = stories.filter((s) => s.finished)
const counts = new Map<PersonaId | null, number>()
for (const s of finishers) counts.set(s.persona, (counts.get(s.persona) ?? 0) + 1)
console.log(`Runners ${stories.length}, finishers ${finishers.length}, DNF ${stories.length - finishers.length}`)
console.log(`Median ${formatClock(field.times[Math.floor(field.times.length / 2)]!)}`)
console.log('Personas:')
for (const [id, n] of [...counts].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${(id ? PERSONAS[id].name : 'none').padEnd(16)} ${String(n).padStart(6)}  ${((n / finishers.length) * 100).toFixed(1)}%`)
}

if (values.upload) {
  const blob = await put(BLOB_PATHNAME, full, {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
  })
  console.log(`Uploaded ${blob.pathname}`)
}
