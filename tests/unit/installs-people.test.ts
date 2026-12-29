import { describe, expect, it } from "vitest"

import { catalogCopies, peopleDays, peopleOnly } from "@/scripts/lib/people"

const parts = Array.from({ length: 40 }, (_, i) => `part-${i}`)
const every = (n: number) => Object.fromEntries(parts.map((part) => [part, n]))

describe("people-only installs", () => {
  it("leaves an ordinary day alone", () => {
    const counts = { "part-0": 9, "part-1": 2 }
    expect(peopleOnly(counts, parts)).toEqual({ copies: 0, before: 11, after: 11, people: counts })
  })

  it("removes each whole-catalog copy and keeps what's on top", () => {
    const day = peopleOnly({ ...every(2), "part-0": 7 }, parts)
    expect(day).toEqual({ copies: 2, before: 85, after: 5, people: { "part-0": 5 } })
  })

  it("still sees a copy that missed a couple of parts, and never goes below zero", () => {
    const day = peopleOnly({ ...every(1), "part-3": 0, "part-4": 0 }, parts)
    expect(day.copies).toBe(1)
    expect(day.after).toBe(0)
  })

  it("doesn't take a day that reached only part of the catalog for a copy", () => {
    const half = Object.fromEntries(parts.slice(0, 20).map((part) => [part, 3]))
    expect(catalogCopies(half, parts)).toBe(0)
  })

  it("leaves out names that aren't parts, and reads counts stored as text", () => {
    const day = peopleOnly({ registry: "50", kanban: "1", "part-0": "3" }, parts)
    expect(day.people).toEqual({ "part-0": 3 })
  })

  it("never reads a day before bots were split out", () => {
    const now = new Date("2026-12-23T10:00:00Z")
    expect(peopleDays(2, now)).toEqual(["2026-12-22", "2026-12-23"])
    expect(peopleDays(30, now)).toEqual(peopleDays(0, now))
    expect(peopleDays(0, now)[0]).toBe("2026-12-20")
  })
})
