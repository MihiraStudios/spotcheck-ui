import { expect, test, type Page } from "@playwright/test"

/** Scrolls to a share of the page, 0 to 1. */
function scrollTo(page: Page, share: number) {
  return page.evaluate((at) => {
    const room = document.documentElement.scrollHeight - window.innerHeight
    window.scrollTo({ top: at * room, behavior: "instant" })
  }, share)
}

/** The line's width on screen and how far down the page is, both 0 to 1. */
function read(page: Page) {
  return page.getByTestId("scroll-line").evaluate((line) => {
    const root = document.documentElement
    return {
      line: line.getBoundingClientRect().width / root.clientWidth,
      page: window.scrollY / (root.scrollHeight - window.innerHeight),
    }
  })
}

test("the scroll line grows across the top as you read down the page", async ({ page }) => {
  await page.goto("/")
  await page.waitForLoadState("networkidle")
  expect((await read(page)).line).toBe(0)

  for (const share of [0.25, 0.5, 1]) {
    await scrollTo(page, share)
    // Sections can change height as they arrive, so compare with where the page is now.
    await expect.poll(async () => Math.abs((await read(page)).line - (await read(page)).page)).toBeLessThan(0.03)
    expect((await read(page)).line).toBeGreaterThan(share - 0.1)
  }

  await scrollTo(page, 0)
  await expect.poll(async () => (await read(page)).line).toBeLessThan(0.01)
})

test("reduced motion hides the scroll line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await expect(page.getByTestId("scroll-line")).toBeHidden()
})
