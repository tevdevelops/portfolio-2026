import { describe, expect, it } from 'vitest'
import { parseResultsHtml } from '../../scripts/philly/parse.ts'
import { CHECKPOINTS, checkpointIndex, STORY_INDICES } from '../../shared/philly/checkpoints.ts'
import { parseBibInput } from '../../shared/philly/input.ts'
import { classifyPersona, halfFade } from '../../shared/philly/persona.ts'
import { buildStories, findBiggestMove, rankBy, sanitizeSplits } from '../../shared/philly/stats.ts'
import { formatClock, parseClock } from '../../shared/philly/time.ts'
import { toPublicStory } from '../../shared/philly/public.ts'
import { crossingCounts, shareIntentUrl, shareText } from '../../shared/philly/share.ts'
import { buildToyData, fillStorySplits, milesAt, stretchPaces } from '../../shared/philly/toys.ts'
import type { RawRunner } from '../../shared/philly/types.ts'

const HALF = checkpointIndex('half')
const FINISH = checkpointIndex('finish')

/** Even-paced splits for a finish time, with an optional second-half fade. */
function splitsFor(finish: number, fade = 0): (number | null)[] {
  const half = finish / (2 + fade)
  return CHECKPOINTS.map((c) => {
    if (c.miles <= CHECKPOINTS[HALF]!.miles) return Math.round((half * c.miles) / CHECKPOINTS[HALF]!.miles)
    const rest = (c.miles - CHECKPOINTS[HALF]!.miles) / (CHECKPOINTS[FINISH]!.miles - CHECKPOINTS[HALF]!.miles)
    return Math.round(half + rest * (finish - half))
  })
}

function runner(bib: number, finish: number | null, overrides: Partial<RawRunner> = {}): RawRunner {
  return {
    bib,
    firstName: `R${bib}`,
    lastName: 'Test',
    city: 'Philadelphia',
    state: 'PA',
    age: 30,
    gender: 'M',
    division: 'Marathon M 30-34',
    gunSeconds: finish,
    chipSeconds: finish,
    splits: finish ? splitsFor(finish) : CHECKPOINTS.map(() => null),
    ...overrides,
  }
}

describe('time', () => {
  it('parses clock strings', () => {
    expect(parseClock('4:48:41')).toBe(17321)
    expect(parseClock('02:26:34')).toBe(8794)
    expect(parseClock('32:42')).toBe(1962)
    expect(parseClock('')).toBeNull()
    expect(parseClock('5:36/M')).toBeNull()
    expect(parseClock('1:75:00')).toBeNull()
  })

  it('formats seconds', () => {
    expect(formatClock(17321)).toBe('4:48:41')
    expect(formatClock(1962)).toBe('32:42')
  })
})

describe('parseBibInput', () => {
  it('accepts bibs and MyChipTime links', () => {
    expect(parseBibInput('21928')).toBe(21928)
    expect(parseBibInput(' #69 ')).toBe(69)
    expect(parseBibInput('https://mychiptime.com/searchevent.php?id=17626&bib=69')).toBe(69)
    expect(parseBibInput('mychiptime.com/searchevent.php?id=17626&bib=1234')).toBe(1234)
  })

  it('rejects anything else', () => {
    expect(parseBibInput('')).toBeNull()
    expect(parseBibInput('0')).toBeNull()
    expect(parseBibInput('tevin')).toBeNull()
    expect(parseBibInput('https://mychiptime.com/searchevent.php?id=17626')).toBeNull()
  })
})

describe('parseResultsHtml', () => {
  const td = (sort: string | null, text = sort ?? '') => (sort == null ? `<td>${text}</td>` : `<td data-sort="${sort}">${text}</td>`)
  const splitCells = (times: string[]) => times.map((t) => td('1') + td(t, t) + td('9:00/M')).join('')
  const row = (cells: string) => `<tr>${cells}</tr>`
  const head = (bib: number, first: string, gun: string, chip: string, gender: string) =>
    td(gun) +
    td(chip) +
    `<td class='results-bib-cell' data-sort="${bib}"><svg><text>${bib}</text></svg></td>` +
    `<td class='results-link-cell'>${first}</td><td class='results-link-cell'>O&#039;Neil</td>` +
    td(null, '<form></form>') +
    td(null, 'Camden') +
    td(null, 'NJ') +
    td('32') +
    td(gender) +
    td('Marathon M 30-34') +
    Array.from({ length: 9 }, () => td('1')).join('')
  const times = ['32:42', '1:04:56', '1:37:34', '2:10:55', '2:18:15', '2:43:15', '3:15:44', '3:31:52', '3:50:54', '4:31:11', '4:36:02', '4:48:41']
  const html =
    `<div><table id="myTable"><thead><tr><th>Gun Time</th></tr></thead><tbody>` +
    row(head(21928, 'Tevin', '20235', '17321', 'M') + splitCells(times)) +
    row(head(18, 'Dee', '99999', '99999', 'F') + splitCells(['30:00', '', '', '', '', '', '', '', '', '', '', ''])) +
    `</tbody></table></div><table><tbody><tr><td data-sort="5">mobile dup</td></tr></tbody></table>`

  it('reads runners, names and splits from the desktop table only', () => {
    const [tevin, dnf, ...rest] = parseResultsHtml(html)
    expect(rest).toHaveLength(0)
    expect(tevin).toMatchObject({
      bib: 21928,
      firstName: 'Tevin',
      lastName: "O'Neil",
      city: 'Camden',
      state: 'NJ',
      age: 32,
      gender: 'M',
      division: 'Marathon M 30-34',
      gunSeconds: 20235,
      chipSeconds: 17321,
    })
    expect(tevin!.splits).toEqual(times.map(parseClock))
    expect(dnf).toMatchObject({ bib: 18, chipSeconds: null, gunSeconds: null, gender: 'F' })
    expect(dnf!.splits[0]).toBe(1800)
    expect(dnf!.splits[1]).toBeNull()
  })
})

describe('sanitizeSplits', () => {
  it('drops times that go backwards or are impossibly fast', () => {
    const splits = splitsFor(14400)
    splits[2] = 100 // earlier than 10K
    splits[9] = splits[8]! + 60 // 5K in a minute
    const clean = sanitizeSplits(splits, 14400)
    expect(clean[2]).toBeNull()
    expect(clean[9]).toBeNull()
    expect(clean[FINISH]).toBe(14400)
  })

  it('drops splits at or after the chip time and stretches far off the runner’s own pace', () => {
    const splits = splitsFor(14400)
    splits[checkpointIndex('40k')] = 21000 // later than the finish
    splits[checkpointIndex('15k')] = splits[checkpointIndex('10k')]! + 600 // 5K in 10 min for a 4h runner
    const clean = sanitizeSplits(splits, 14400)
    expect(clean[checkpointIndex('40k')]).toBeNull()
    expect(clean[checkpointIndex('15k')]).toBeNull()
    expect(clean[checkpointIndex('20k')]).toBe(splitsFor(14400)[checkpointIndex('20k')])
    expect(clean[FINISH]).toBe(14400)
  })

  it('ignores a finish time on a runner with no chip time', () => {
    expect(sanitizeSplits(splitsFor(14400), null)[FINISH]).toBeNull()
  })
})

describe('rankBy', () => {
  it('uses competition ranking for ties and skips missing values', () => {
    const ranks = rankBy(
      [
        { bib: 1, t: 10 },
        { bib: 2, t: 5 },
        { bib: 3, t: 10 },
        { bib: 4, t: null },
        { bib: 5, t: 20 },
      ],
      (x) => x.t,
    )
    expect(Object.fromEntries(ranks)).toEqual({ 2: 1, 1: 2, 3: 2, 5: 4 })
  })
})

describe('findBiggestMove', () => {
  it('returns null when the runner never gained a place', () => {
    expect(findBiggestMove(CHECKPOINTS.map((_, i) => 100 + i))).toBeNull()
  })

  it('finds the largest gain between story checkpoints, skipping non-story ones', () => {
    const ranks = CHECKPOINTS.map(() => 500 as number | null)
    ranks[checkpointIndex('30k')] = 500
    ranks[checkpointIndex('20m')] = 100 // not a story checkpoint
    ranks[checkpointIndex('35k')] = 300
    expect(findBiggestMove(ranks)).toEqual({ from: checkpointIndex('30k'), to: checkpointIndex('35k'), passed: 200 })
  })
})

describe('classifyPersona', () => {
  const flatRanks = CHECKPOINTS.map(() => 100)
  const persona = (fade: number, ranks: (number | null)[] = flatRanks) =>
    classifyPersona({ splits: splitsFor(14400, fade), ranks, finishers: 10000 })

  it('buckets by second-half fade', () => {
    expect(halfFade(splitsFor(14400, 0.05))).toBeCloseTo(0.05, 2)
    expect(persona(0.2)).toBe('hit-the-wall')
    expect(persona(0.08)).toBe('went-out-hot')
    expect(persona(0.01)).toBe('metronome')
    expect(persona(-0.03)).toBe('closer')
  })

  it('calls a late collapse a wall even when the halves look fine', () => {
    const splits = splitsFor(14400, 0.05)
    splits[checkpointIndex('40k')] = splits[checkpointIndex('35k')]! + 3000
    expect(classifyPersona({ splits, ranks: flatRanks, finishers: 10000 })).toBe('hit-the-wall')
  })

  it('spots late surgers and steady climbers before pace buckets', () => {
    const surge = [...flatRanks]
    surge[checkpointIndex('35k')] = 900 // passed 600 of 10,000 (6%) after 35K
    surge[FINISH] = 300
    expect(persona(0.05, surge)).toBe('late-surger')

    const climbing = CHECKPOINTS.map((_, i) => 1000 - i * 10)
    expect(persona(0.05, climbing)).toBe('steady-climber')
  })

  it('returns null without a half split', () => {
    const splits = splitsFor(14400)
    splits[HALF] = null
    expect(classifyPersona({ splits, ranks: flatRanks, finishers: 10000 })).toBeNull()
  })
})

describe('buildStories', () => {
  const field = [
    runner(1, 10800),
    runner(2, 12600, { gender: 'F', division: 'Marathon F 30-34' }),
    runner(3, 14400),
    runner(4, 16200),
    runner(5, null, { splits: [...splitsFor(14400).slice(0, 5), ...Array(7).fill(null)] }),
  ]
  const { stories, field: data } = buildStories(field, 2026)
  const byBib = Object.fromEntries(stories.map((s) => [s.bib, s]))

  it('places finishers overall, by gender and by division', () => {
    expect(byBib[3]!.place).toEqual({ overall: 3, gender: 2, division: 2 })
    expect(byBib[3]!.totals).toEqual({ finishers: 4, gender: 3, division: 3 })
    expect(byBib[3]!.beatPercent).toBe(25)
    expect(byBib[3]!.ranks[FINISH]).toBe(3)
  })

  it('ranks checkpoints among finishers only, ignoring mats that missed people', () => {
    const k30 = checkpointIndex('30k')
    const missed = field.map((r) => (r.bib === 1 ? { ...r, splits: r.splits.map((t, i) => (i === k30 ? null : t)) } : r))
    const ranked = Object.fromEntries(buildStories(missed, 2026).stories.map((s) => [s.bib, s]))
    // Bib 1 has no 30K read but is still estimated first there; bib 3 stays third, and the DNF isn't counted.
    expect(ranked[1]!.ranks[k30]).toBe(1)
    expect(ranked[3]!.ranks[k30]).toBe(3)
    expect(ranked[5]!.ranks.every((r) => r == null)).toBe(true)
  })

  it('gives DNFs their furthest checkpoint and no place', () => {
    expect(byBib[5]).toMatchObject({ finished: false, place: null, persona: null, beatPercent: null })
    expect(byBib[5]!.furthest).toEqual({ index: HALF, seconds: splitsFor(14400)[HALF] })
  })

  it('publishes only anonymous sorted times', () => {
    expect(data).toMatchObject({ year: 2026, times: [10800, 12600, 14400, 16200], genders: 'MFMM' })
    expect(Object.values(data.personaCounts).reduce((a, b) => a + b, 0)).toBe(4)
  })
})

describe('toy data', () => {
  it('fills missing story splits by distance and pins the finish to chip time', () => {
    const splits = splitsFor(14400)
    splits[checkpointIndex('15k')] = null
    splits[FINISH] = 99999 // stray finish value
    const filled = fillStorySplits(splits, 14400)
    const k15 = STORY_INDICES.indexOf(checkpointIndex('15k'))
    expect(filled).toHaveLength(STORY_INDICES.length)
    expect(filled[k15]).toBeCloseTo(splitsFor(14400)[checkpointIndex('15k')]!, -1)
    expect(filled.at(-1)).toBe(14400)
  })

  it('reports null pace on both sides of a missing split', () => {
    const splits = splitsFor(14400)
    splits[checkpointIndex('10k')] = null
    const paces = stretchPaces(splits)
    const k10 = STORY_INDICES.indexOf(checkpointIndex('10k'))
    expect(paces[k10]).toBeNull()
    expect(paces[k10 + 1]).toBeNull()
    expect(paces[0]).toBeCloseTo(14400 / 2 / CHECKPOINTS[HALF]!.miles, 0)
  })

  it('builds anonymous replay rows and medians for finishers only', () => {
    const { stories } = buildStories(
      [runner(1, 10800), runner(2, 14400, { gender: 'F' }), runner(3, null, { splits: splitsFor(14400).map((t, i) => (i < 3 ? t : null)) })],
      2026,
    )
    const { replay, medians } = buildToyData(stories)
    expect(replay.splits).toHaveLength(2 * STORY_INDICES.length)
    expect(replay.stride).toBe(STORY_INDICES.length)
    expect(JSON.stringify(replay)).not.toMatch(/R1|Test|Philadelphia/)
    expect(medians.all).toHaveLength(STORY_INDICES.length)
    expect(medians.gender).toEqual({}) // groups under 20 runners are dropped
  })
})

describe('milesAt', () => {
  const miles = [10, 20]
  it('moves at an even pace between checkpoints and stops at the finish', () => {
    expect(milesAt([1000, 3000], 0, miles, 500)).toBe(5)
    expect(milesAt([1000, 3000], 0, miles, 2000)).toBe(15)
    expect(milesAt([1000, 3000], 0, miles, 9999)).toBe(20)
    expect(milesAt([9, 9, 1000, 3000], 2, miles, 0)).toBe(0)
  })
})

describe('toPublicStory', () => {
  const { stories } = buildStories([runner(7, 14400, { firstName: 'Dee', lastName: 'Secret', city: 'Camden', state: 'NJ', age: 41 })], 2026)
  const full = stories[0]!

  it('sends the race, never the last name, age, city or state', () => {
    const out = toPublicStory(full, { withName: true })
    expect(out.firstName).toBe('Dee')
    expect(out.chipSeconds).toBe(14400)
    const json = JSON.stringify(out)
    for (const leak of ['Secret', 'Camden', '"NJ"', 'lastName', '"age"', '"city"', '"state"']) expect(json).not.toContain(leak)
  })

  it('drops the first name for compare lookups', () => {
    expect(toPublicStory(full, { withName: false }).firstName).toBe('')
  })
})

describe('share', () => {
  const { stories } = buildStories([runner(1, 10800), runner(2, 14400), runner(3, 17321), runner(4, null, { splits: splitsFor(14400).map((t, i) => (i <= HALF ? t : null)) })], 2026)
  const pub = (bib: number) => toPublicStory(stories.find((s) => s.bib === bib)!, { withName: true })

  it('builds encoded intent URLs, link-only for Facebook and LinkedIn', () => {
    const args = { text: 'I ran 4:48:41 & lived', url: 'https://example.com/lab/philly-wrapped/2026/3' }
    const x = new URL(shareIntentUrl('x', args))
    expect(x.origin + x.pathname).toBe('https://x.com/intent/post')
    expect(x.searchParams.get('text')).toBe(args.text)
    expect(x.searchParams.get('url')).toBe(args.url)
    expect(new URL(shareIntentUrl('bluesky', args)).searchParams.get('text')).toBe(`${args.text} ${args.url}`)
    expect(new URL(shareIntentUrl('whatsapp', args)).searchParams.get('text')).toBe(`${args.text} ${args.url}`)
    expect(new URL(shareIntentUrl('facebook', args)).searchParams.get('u')).toBe(args.url)
    expect(shareIntentUrl('linkedin', args)).not.toContain('lived')
  })

  it('writes a finisher line with time and beat percent, and a DNF line with the furthest point', () => {
    expect(shareText(pub(3))).toMatch(/^I ran the Philly Marathon in 4:48:41 and beat \d+% of finishers\./)
    expect(shareText(pub(4))).toBe('I made it to Half at the Philly Marathon. My race, replayed:')
  })

  it('counts who was home and who was still running at a time', () => {
    const replay = { miles: [13.1, 26.2], stride: 2, splits: [5000, 10800, 7000, 14400, 8000, 17321] }
    expect(crossingCounts(replay, 17321)).toEqual({ home: 2, out: 0 })
    expect(crossingCounts(replay, 14400)).toEqual({ home: 1, out: 1 })
  })
})
