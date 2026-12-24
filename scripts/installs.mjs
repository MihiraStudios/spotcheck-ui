// Prints Surya's private counts from the Upstash database the site counts into (see lib/counts.ts):
// downloads of each component's registry file, and Copy clicks on the site.
// Get the variables first with `vercel env pull .env.counts --environment=production`, then run
// `pnpm installs`. They live in their own file because Next.js loads .env.local, and a local dev
// server holding them would add to the real counts.
// Pass a number of days to see recent ones only: `pnpm installs 7`.
// `pnpm installs people` (or `pnpm installs people 7`) shows people only: no bots, and no scripts
// copying the whole catalog (see lib/people.ts).
import { readFile } from "node:fs/promises"

import { Redis } from "@upstash/redis"

import { PEOPLE_FROM, peopleDays, peopleOnly } from "./lib/people.ts"

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
if (!url || !token) {
  console.error("No Upstash variables. Run `vercel env pull .env.counts --environment=production` first.")
  process.exit(1)
}
const redis = new Redis({ url, token })
const args = process.argv.slice(2)
const people = args.includes("people")
const days = Number(args.find((arg) => arg !== "people")) || 0

async function totals(key) {
  if (!days) return (await redis.hgetall(key)) ?? {}
  const sum = {}
  for (let i = 0; i < days; i++) {
    const day = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10)
    for (const [name, n] of Object.entries((await redis.hgetall(`${key}:${day}`)) ?? {})) {
      sum[name] = (sum[name] ?? 0) + Number(n)
    }
  }
  return sum
}

function table(columns, label) {
  const names = [...new Set(columns.flatMap(([, counts]) => Object.keys(counts)))]
  const rows = names
    .map((name) => Object.fromEntries([[label, name], ...columns.map(([title, counts]) => [title, Number(counts[name] ?? 0)])]))
    .sort((a, b) => columns.reduce((diff, [title]) => diff || b[title] - a[title], 0))
  if (rows.length === 0) console.log("  Nothing yet.\n")
  else console.table(rows)
}

async function printPeople() {
  const registry = JSON.parse(await readFile(new URL("../registry.json", import.meta.url), "utf8"))
  const names = registry.items.map((item) => item.name)
  const seen = new Set()
  const byDay = []
  const total = {}
  // Every day since the split is read, so a part only counts as missing from a copy once it exists.
  for (const day of peopleDays(0)) {
    const [cli, bot, browser] = await Promise.all(
      ["cli", "bot", "browser"].map(async (kind) => (await redis.hgetall(`registry:${kind}:${day}`)) ?? {}),
    )
    for (const name of names) if (name in cli || name in bot || name in browser) seen.add(name)
    byDay.push({ day, ...peopleOnly(cli, [...seen]) })
  }
  const wanted = new Set(peopleDays(days))
  const shown = byDay.filter(({ day }) => wanted.has(day))
  for (const { people: counts } of shown) {
    for (const [name, n] of Object.entries(counts)) total[name] = (total[name] ?? 0) + n
  }

  console.log(`People only, ${shown[0]?.day} to ${shown.at(-1)?.day}, counted in UTC days.`)
  console.log(`Starts on ${PEOPLE_FROM}: before that, bots and people were saved as one number.\n`)
  console.log("copies = times a script seems to have downloaded the whole catalog that day; one download")
  console.log("of every part is taken off for each. An estimate, and smaller scripts can still be in here.")
  console.log("Installing one component also downloads the files it depends on.")
  console.table(shown.map(({ day, before, copies, after }) => ({ day, cli: before, copies, people: after })))
  console.log(`Total: ${shown.reduce((sum, { after }) => sum + after, 0)}\n`)
  table([["people", total]], "component")
}

if (people) {
  await printPeople()
  process.exit(0)
}

console.log(days ? `Last ${days} day(s), counted in UTC days.\n` : "All time.\n")

console.log("Downloads: cli = someone ran `npx shadcn add` (or an agent did for them), browser = someone")
console.log("opened the JSON, bot = mirrors, directory crawlers, uptime checks and scripts.")
console.log("Installing one component also downloads the files it depends on.")
console.log("Before the bot column existed, bots were counted in cli, so older cli numbers are high.")
table(
  [["cli", await totals("registry:cli")], ["bot", await totals("registry:bot")], ["browser", await totals("registry:browser")]],
  "component",
)

console.log("Who downloaded, by the tool's name (all files together):")
table([["requests", await totals("registry:agents")]], "tool")

console.log("Copy clicks on an install command, per component:")
table([["copies", await totals("copies:install")]], "component")

console.log("Copy clicks on a code block, per page:")
table([["copies", await totals("copies:code")]], "page")
