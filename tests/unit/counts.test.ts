import { describe, expect, it } from "vitest"

import {
  agentName,
  componentFromPath,
  copiedComponents,
  countCopy,
  countRegistryFetch,
  fetchKind,
  isCountedPage,
} from "@/lib/counts"

// User agents seen fetching /r/*.json in Vercel's request log on 15 Dec 2026.
const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"
const BINGBOT = "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"

describe("install count", () => {
  it("reads the component name from a registry path", () => {
    expect(componentFromPath("/r/diff-review.json")).toBe("diff-review")
    expect(componentFromPath("/r/registry.json")).toBe("registry")
    expect(componentFromPath("/r/diff-review.json.map")).toBeNull()
    expect(componentFromPath("/r/../secrets.json")).toBeNull()
    expect(componentFromPath("/components/diff-review")).toBeNull()
  })

  it("does nothing without the Upstash variables", async () => {
    await expect(countRegistryFetch("diff-review", "node")).resolves.toBeUndefined()
  })
})

describe("fetchKind", () => {
  it("counts the shadcn CLI and coding agents as installs", () => {
    expect(fetchKind("node")).toBe("cli")
    expect(fetchKind("shadcn")).toBe("cli")
    expect(fetchKind("Claude-User (claude-code/2.1.335; +https://support.anthropic.com/)")).toBe("cli")
  })

  it("counts a person's browser as a browser", () => {
    expect(fetchKind(CHROME)).toBe("browser")
  })

  it("counts mirrors, crawlers, health checks and scripts as bots", () => {
    for (const agent of [
      "SiteGenerator.net-LocalMirror/1.0",
      "QuestStudio-Runner/1.0 (+materials)",
      "shadcn-registry-health/1.0",
      "21st-discovery",
      "sh4dcn-directory-enricher (+https://sh4dcn.netlify.app)",
      "curl/8.0",
      "undici",
      BINGBOT,
      "",
      null,
    ]) {
      expect(fetchKind(agent), String(agent)).toBe("bot")
    }
  })
})

describe("agentName", () => {
  it("keeps only the tool's name", () => {
    expect(agentName("SiteGenerator.net-LocalMirror/1.0")).toBe("SiteGenerator.net-LocalMirror")
    expect(agentName("QuestStudio-Runner/1.0 (+materials)")).toBe("QuestStudio-Runner")
    expect(agentName("node")).toBe("node")
    expect(agentName("Claude-User (claude-code/2.1.335)")).toBe("Claude-User")
  })

  it("names browsers 'browser' and crawlers posing as browsers by their bot word", () => {
    expect(agentName(CHROME)).toBe("browser")
    expect(agentName(BINGBOT)).toBe("bingbot")
  })

  it("never stores more than 40 safe characters", () => {
    expect(agentName(null)).toBe("(none)")
    expect(agentName(`${"x".repeat(80)}<script>/1.0`)).toHaveLength(40)
    expect(agentName("<>!/1.0")).toBe("(other)")
  })
})

describe("copy count", () => {
  const known = new Set(["diff-review", "model-race"])

  it("finds the known components in an install command", () => {
    const command =
      "npx shadcn@latest add https://spotcheckui.com/r/diff-review.json https://spotcheckui.com/r/model-race.json"
    expect(copiedComponents(command, known)).toEqual(["diff-review", "model-race"])
    expect(copiedComponents("npx shadcn@latest add https://x.dev/r/made-up.json", known)).toEqual([])
    expect(copiedComponents('export function DiffReview() {}', known)).toEqual([])
  })

  it("counts only the site's own pages", () => {
    expect(isCountedPage("/")).toBe(true)
    expect(isCountedPage("/components/diff-review")).toBe(true)
    expect(isCountedPage("/docs/installation")).toBe(true)
    expect(isCountedPage("/field-notes/why-review")).toBe(true)
    expect(isCountedPage("/admin")).toBe(false)
    expect(isCountedPage("/components/<script>")).toBe(false)
    expect(isCountedPage(`/docs/${"a".repeat(120)}`)).toBe(false)
  })

  it("does nothing without the Upstash variables", async () => {
    await expect(countCopy(["diff-review"], "/components/diff-review")).resolves.toBeUndefined()
  })
})
