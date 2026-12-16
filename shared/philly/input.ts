/**
 * Reads a bib from what a runner types or pastes: "1234", "#1234", or a MyChipTime
 * result link such as https://mychiptime.com/searchevent.php?id=17626&bib=1234.
 */
export function parseBibInput(input: string): number | null {
  const value = input.trim()
  if (!value) return null

  const plain = value.replace(/^#/, '')
  if (/^\d{1,6}$/.test(plain)) return toBib(plain)

  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`)
    const bib = url.searchParams.get('bib')
    if (bib && /^\d{1,6}$/.test(bib)) return toBib(bib)
  } catch {
    // Not a URL.
  }
  return null
}

function toBib(digits: string): number | null {
  const n = Number(digits)
  return n > 0 ? n : null
}
