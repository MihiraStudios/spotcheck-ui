import { Redis } from "@upstash/redis"

// Private counts for Surya, kept in Upstash Redis and read with `pnpm installs`. Nothing on the
// site shows them. Only counts are stored: no IP address and no full user agent. For requests that
// don't come from a browser, the first word of the user agent (a tool's name, such as "node" or
// "SiteGenerator.net-LocalMirror") is counted too, so bots can be told apart from installs.
// Without the Upstash variables (local dev, CI, previews) every function here does nothing.
//
// - registry:{cli|bot|browser}    fetches of /r/{name}.json, which is what `npx shadcn add` downloads.
//                                 `bot` only exists from the release that added it; before that,
//                                 bots were counted in `cli`.
// - registry:agents               the same fetches, per tool name (see agentName)
// - copies:install                Copy clicks on an install command, per component
// - copies:code                   Copy clicks on a code block, per page
// Each also has a per-day key, `{key}:{YYYY-MM-DD}` in UTC, kept for 400 days.

const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
const redis = url && token ? new Redis({ url, token }) : null

const DAY_KEY_TTL = 60 * 60 * 24 * 400

async function bump(key: string, fields: string[], now: Date) {
  if (!redis || fields.length === 0) return
  const dayKey = `${key}:${now.toISOString().slice(0, 10)}`
  const pipeline = redis.pipeline()
  for (const field of fields) pipeline.hincrby(key, field, 1).hincrby(dayKey, field, 1)
  pipeline.expire(dayKey, DAY_KEY_TTL)
  try {
    await pipeline.exec()
  } catch {
    // A missed count must never break an install or a copy.
  }
}

export function componentFromPath(pathname: string): string | null {
  return /^\/r\/([a-z0-9-]+)\.json$/.exec(pathname)?.[1] ?? null
}

// Crawlers that pretend to be a browser still name themselves somewhere in the user agent.
const BROWSER_BOT = /bot|crawl|spider|slurp|headless|preview|scrap|archive|lighthouse/i

// Tools a person uses to install a part: the shadcn CLI (it sends "node" or "shadcn"), the other
// JavaScript runtimes and package managers, and Claude Code fetching on someone's behalf
// ("Claude-User/..."). Seen in Vercel's request log on 15 Dec 2026.
// The name must end there ("shadcn", "shadcn/4.0"), so "shadcn-registry-health" isn't one.
const INSTALLER = /^(node|shadcn|bun|deno|npm|pnpm|yarn|claude-user)(?=$|[\s/(;])/i

/**
 * Who fetched a registry file. "cli" is a person installing, "browser" is a person reading the JSON,
 * "bot" is everything else: mirrors, directory crawlers, uptime checks and scripts. Anything that
 * isn't a known installer counts as a bot, so `cli` stays close to real installs.
 */
export function fetchKind(userAgent: string | null): "browser" | "cli" | "bot" {
  const agent = userAgent?.trim() ?? ""
  if (agent.startsWith("Mozilla/")) return BROWSER_BOT.test(agent) ? "bot" : "browser"
  return INSTALLER.test(agent) ? "cli" : "bot"
}

/** The tool's name: the user agent's first word without its version, or "browser" / "(none)". */
export function agentName(userAgent: string | null): string {
  const agent = userAgent?.trim() ?? ""
  if (!agent) return "(none)"
  if (agent.startsWith("Mozilla/") && !BROWSER_BOT.test(agent)) return "browser"
  // A crawler posing as a browser: the word that gives it away ("bingbot/2.0" in "Mozilla/5.0
  // (compatible; bingbot/2.0; ...)"). Anything else: its first word ("node", "curl/8.0").
  const words = agent.split(/[\s;()]+/).filter(Boolean)
  const word = agent.startsWith("Mozilla/") ? (words.find((w) => BROWSER_BOT.test(w)) ?? "") : (words[0] ?? "")
  // Only the name, never a version or a URL; capped so a made-up user agent can't fill the hash.
  const name = (word.split("/")[0] ?? "").replace(/[^A-Za-z0-9._-]/g, "").slice(0, 40)
  return name || "(other)"
}

export async function countRegistryFetch(name: string, userAgent: string | null, now = new Date()) {
  await Promise.all([
    bump(`registry:${fetchKind(userAgent)}`, [name], now),
    bump("registry:agents", [agentName(userAgent)], now),
  ])
}

/** The registry components named in copied text, such as an install command. */
export function copiedComponents(text: string, known: ReadonlySet<string>): string[] {
  const names = [...text.matchAll(/\/r\/([a-z0-9-]+)\.json/g)].map((match) => match[1] ?? "")
  return [...new Set(names)].filter((name) => known.has(name))
}

/** Only the site's own pages are counted, so the hash can't fill with made-up paths. */
export function isCountedPage(page: string): boolean {
  return page.length <= 100 && /^\/((components|docs|field-notes)(\/[a-z0-9-]+)*)?$/.test(page)
}

/** An install command counts once per component in it; any other copy counts against its page. */
export function countCopy(components: string[], page: string, now = new Date()) {
  return components.length > 0 ? bump("copies:install", components, now) : bump("copies:code", [page], now)
}
