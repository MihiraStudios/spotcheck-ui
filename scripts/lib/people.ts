// Takes whole-catalog copies out of a day's CLI downloads, for `pnpm installs people`.
// A script copying every part can call itself "node", exactly like the shadcn CLI, so its name
// can't give it away. What does is that nearly every part was downloaded that day.

type Counts = Record<string, number | string>

/** The first full UTC day on which known bots were kept out of the cli count (released 19 Dec 2026). */
export const PEOPLE_FROM = "2026-12-20"

// A copy still counts as one when it misses a few parts (a failed fetch, a part released that day).
const MAY_MISS = 0.05

/**
 * How many times the whole catalog was copied that day: the most copies that nearly every part's
 * count can account for. An estimate: enough real installs in one day would look the same.
 */
export function catalogCopies(counts: Counts, parts: readonly string[]): number {
  if (parts.length === 0) return 0
  const sorted = parts.map((part) => Number(counts[part] ?? 0)).sort((a, b) => a - b)
  return sorted[Math.floor(parts.length * MAY_MISS)] ?? 0
}

/** One day's cli counts with whole-catalog copies removed. Names that aren't parts are left out. */
export function peopleOnly(counts: Counts, parts: readonly string[]) {
  const copies = catalogCopies(counts, parts)
  const people: Record<string, number> = {}
  let before = 0
  let after = 0
  for (const part of parts) {
    const n = Number(counts[part] ?? 0)
    const left = Math.max(0, n - copies)
    before += n
    after += left
    if (left > 0) people[part] = left
  }
  return { copies, before, after, people }
}

/** The UTC days to read, oldest first: the last `days` (0 = all), never before PEOPLE_FROM. */
export function peopleDays(days: number, now = new Date()): string[] {
  const list: string[] = []
  for (let i = 0; !days || i < days; i++) {
    const day = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10)
    if (day < PEOPLE_FROM) break
    list.unshift(day)
  }
  return list
}
