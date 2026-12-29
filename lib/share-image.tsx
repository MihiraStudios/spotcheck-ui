import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

/**
 * The share image for one page: the card X, Hacker News, Slack and the rest show when someone
 * posts a link. It's drawn in the Ledger skin, light mode: the site's default look.
 *
 * The fonts are static copies of the site's own (Archivo's width axis set to its narrowest for the
 * display type), because the image renderer can't read variable or WOFF2 fonts. Their licences
 * sit beside them in assets/share-image/.
 */

const SIZE = { width: 1200, height: 630 }

const PAPER = "#edefec"
const INK = "#0d0e11"
const MUTE = "#5c616a"
const ACCENT = "#2433e0"
const ON_ACCENT = "#ffffff"
const RULE = `4px solid ${INK}`

const FONT_DIR = join(process.cwd(), "assets/share-image")

async function fonts() {
  const read = (file: string) => readFile(join(FONT_DIR, file))
  const [display, regular, semibold, mono] = await Promise.all([
    read("archivo-display.ttf"),
    read("archivo-regular.ttf"),
    read("archivo-semibold.ttf"),
    read("ibm-plex-mono-latin-500-normal.woff"),
  ])
  return [
    { name: "Display", data: display, weight: 900 as const, style: "normal" as const },
    { name: "Body", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Body", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ]
}

/** Shorter titles set larger, so a one-word part fills the card and a long field note still fits. */
function titleSize(title: string) {
  if (title.length <= 9) return 200
  if (title.length <= 12) return 176
  if (title.length <= 16) return 132
  if (title.length <= 24) return 112
  if (title.length <= 44) return 92
  return 76
}

type ShareImage = {
  /** Top right, such as "Components · AI". */
  section: string
  /** The small line over the title, such as "React component for shadcn/ui". */
  kicker: string
  title: string
  description: string
  /** Bottom left: the page's address without https://. */
  address: string
  /** Bottom right, on the accent: the engine, "Docs" or the date. */
  tag: string
}

export async function shareImage({ section, kicker, title, description, address, tag }: ShareImage) {
  const label = { fontFamily: "Mono", fontSize: 21, letterSpacing: "0.08em", textTransform: "uppercase" as const }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: PAPER,
          color: INK,
          fontFamily: "Body",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 80,
            padding: "0 44px",
            borderBottom: RULE,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 44, textTransform: "uppercase" }}>
            <span>Spotcheck</span>
            <span style={{ color: ACCENT }}>/</span>
            <span>UI</span>
          </div>
          <div style={{ ...label, display: "flex" }}>{section}</div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flexGrow: 1,
            padding: "40px 44px 36px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ ...label, display: "flex", alignItems: "center", color: MUTE }}>
              <div style={{ width: 16, height: 16, background: ACCENT, marginRight: 14 }} />
              {kicker}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 22,
                fontFamily: "Display",
                fontSize: titleSize(title),
                lineHeight: 0.9,
                letterSpacing: "-0.01em",
                textTransform: "uppercase",
              }}
            >
              {title}
            </div>
          </div>
          <div style={{ display: "flex", maxWidth: 960, fontSize: 31, lineHeight: 1.3, lineClamp: 3 }}>{description}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", height: 76, borderTop: RULE }}>
          <div
            style={{
              ...label,
              display: "flex",
              alignItems: "center",
              flexShrink: 1,
              minWidth: 0,
              padding: "0 44px",
              letterSpacing: "0.02em",
              textTransform: "none",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {address}
          </div>
          <div
            style={{
              ...label,
              display: "flex",
              alignItems: "center",
              padding: "0 44px",
              flexShrink: 0,
              background: ACCENT,
              color: ON_ACCENT,
              textTransform: "none",
              whiteSpace: "nowrap",
            }}
          >
            {tag}
          </div>
        </div>
      </div>
    ),
    { ...SIZE, fonts: await fonts() },
  )
}
