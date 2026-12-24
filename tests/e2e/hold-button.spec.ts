import { expect, test, type Locator, type Page } from "@playwright/test"

const IDLE = "Hold to delete"
const DONE = "Done · press to reset"
const HOLD_MS = 1200

/** Opens the demo with the page's clock stopped, so a hold lasts exactly as long as the test says. */
async function open(page: Page) {
  await page.clock.install()
  await page.goto("/components/hold-button")
  await page.waitForLoadState("networkidle")
  const button = page.getByTestId("demo").getByRole("button")
  await expect(button).toHaveText(IDLE)
  await button.scrollIntoViewIfNeeded()
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
  return button
}

/** Presses the real pointer on the middle of the button, without letting go. */
async function press(page: Page, button: Locator) {
  const box = await button.boundingBox()
  if (!box) throw new Error("No box")
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
}

/** How much of the button the fill covers on screen, 0 to 1. */
function filled(button: Locator) {
  return button.evaluate((element) => {
    const fill = element.querySelector("[data-part=fill]")
    return (fill?.getBoundingClientRect().width ?? 0) / element.clientWidth
  })
}

/** Runs the page's clock past the end of a hold. */
async function finish(page: Page, button: Locator) {
  await page.clock.runFor(HOLD_MS + 100)
  await expect(button).toContainText(DONE)
}

test("the fill grows during the hold and covers the button at the end", async ({ page }) => {
  const button = await open(page)
  expect(await filled(button)).toBe(0)

  await press(page, button)
  await page.clock.runFor(HOLD_MS / 4)
  expect(await filled(button)).toBeCloseTo(0.25, 1)
  await page.clock.runFor(HOLD_MS / 2)
  expect(await filled(button)).toBeCloseTo(0.75, 1)

  await finish(page, button)
  expect(await filled(button)).toBeCloseTo(1, 1)
  await page.mouse.up()
})

test("letting go early empties the fill", async ({ page }) => {
  const button = await open(page)
  await press(page, button)
  await page.clock.runFor(HOLD_MS / 2)
  expect(await filled(button)).toBeCloseTo(0.5, 1)

  await page.mouse.up()
  await page.clock.runFor(HOLD_MS)
  expect(await filled(button)).toBe(0)
  await expect(button).toHaveText(IDLE)
})

test("letting go after a full hold keeps it confirmed, and the next press resets it", async ({ page }) => {
  const button = await open(page)
  // Counts the clicks the browser sends, so the check below can't run before the one that caused the bug.
  await button.evaluate((element) => element.addEventListener("click", () => (element.dataset.clicked = "true")))
  await press(page, button)
  await finish(page, button)
  await page.mouse.up()
  await expect(button).toHaveAttribute("data-clicked", "true")
  await page.clock.runFor(200)
  await expect(button).toContainText(DONE)
  expect(await filled(button)).toBeCloseTo(1, 1)

  await button.click()
  await expect(button).toHaveText(IDLE)
  expect(await filled(button)).toBe(0)
  await expect(page.getByTestId("hold-count")).toHaveText("Confirmed 1 times")
})

test("letting go outside the button doesn't use up the next press", async ({ page }) => {
  const button = await open(page)
  await press(page, button)
  await finish(page, button)
  await page.mouse.move(2, 2)
  await page.mouse.up()
  await expect(button).toContainText(DONE)

  await button.click()
  await expect(button).toHaveText(IDLE)
})

for (const key of ["Space", "Enter"]) {
  test(`holding ${key} keeps it confirmed after letting go, and the next press resets it`, async ({ page }) => {
    const button = await open(page)
    // Firefox clicks a button when Space comes up unless keyup is cancelled, so check that it is.
    await page.evaluate(() => {
      window.addEventListener("keyup", (event) => (document.body.dataset.keyup = String(event.defaultPrevented)))
    })
    await button.focus()
    await page.keyboard.down(key)
    await page.clock.runFor(HOLD_MS / 2)
    expect(await filled(button)).toBeCloseTo(0.5, 1)
    await finish(page, button)
    await page.keyboard.up(key)
    await expect(page.locator("body")).toHaveAttribute("data-keyup", "true")
    await page.clock.runFor(200)
    await expect(button).toContainText(DONE)

    await page.keyboard.press(key)
    await expect(button).toHaveText(IDLE)
  })
}

test("a screen reader's click resets it after a keyboard hold", async ({ page }) => {
  const button = await open(page)
  await button.focus()
  await page.keyboard.down("Space")
  await finish(page, button)
  await page.keyboard.up("Space")
  await button.evaluate((element: HTMLButtonElement) => element.click())
  await expect(button).toHaveText(IDLE)
})
