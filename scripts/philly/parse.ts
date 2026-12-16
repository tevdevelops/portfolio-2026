import { CHECKPOINTS } from '../../shared/philly/checkpoints.ts'
import { parseClock } from '../../shared/philly/time.ts'
import type { Gender, RawRunner } from '../../shared/philly/types.ts'

/** MyChipTime's sort value for a missing time. */
const NO_TIME = 99999
/** Column where the split triples (rank, elapsed time, pace) begin. */
const FIRST_SPLIT_COLUMN = 20

const COLUMN = {
  gun: 0,
  chip: 1,
  bib: 2,
  firstName: 3,
  lastName: 4,
  city: 6,
  state: 7,
  age: 8,
  gender: 9,
  division: 10,
} as const

interface Cell {
  sort: string | null
  text: string
}

function decodeEntities(s: string): string {
  return s
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
}

function parseCells(rowHtml: string): Cell[] {
  const cells: Cell[] = []
  for (const m of rowHtml.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)) {
    const sort = /data-sort="([^"]*)"/.exec(m[1] ?? '')?.[1] ?? null
    const text = decodeEntities((m[2] ?? '').replace(/<[^>]+>/g, '')).trim()
    cells.push({ sort: sort == null ? null : decodeEntities(sort), text })
  }
  return cells
}

function seconds(cell: Cell | undefined): number | null {
  const n = Number(cell?.sort)
  return cell?.sort && Number.isFinite(n) && n > 0 && n < NO_TIME ? n : null
}

function toGender(value: string): Gender {
  return value === 'M' || value === 'F' ? value : 'X'
}

/** Parses the full-field results fragment from searchResultGen.php (desktop table only). */
export function parseResultsHtml(html: string): RawRunner[] {
  const start = html.indexOf('id="myTable"')
  if (start === -1) throw new Error('Results table not found')
  const end = html.indexOf('</table>', start)
  const table = html.slice(start, end).replace(/<svg[\s\S]*?<\/svg>/g, '')
  const body = table.slice(table.indexOf('<tbody>'))

  const runners: RawRunner[] = []
  for (const row of body.split(/<tr[\s>]/).slice(1)) {
    const c = parseCells(row)
    const bib = Number(c[COLUMN.bib]?.sort)
    if (!Number.isInteger(bib) || bib <= 0) continue
    const age = Number(c[COLUMN.age]?.sort)
    runners.push({
      bib,
      firstName: c[COLUMN.firstName]?.text ?? '',
      lastName: c[COLUMN.lastName]?.text ?? '',
      city: c[COLUMN.city]?.text ?? '',
      state: c[COLUMN.state]?.text ?? '',
      age: Number.isInteger(age) && age > 0 ? age : null,
      gender: toGender(c[COLUMN.gender]?.sort ?? ''),
      division: c[COLUMN.division]?.sort ?? '',
      gunSeconds: seconds(c[COLUMN.gun]),
      chipSeconds: seconds(c[COLUMN.chip]),
      splits: CHECKPOINTS.map((_, k) => parseClock(c[FIRST_SPLIT_COLUMN + 3 * k + 1]?.text)),
    })
  }
  return runners
}
