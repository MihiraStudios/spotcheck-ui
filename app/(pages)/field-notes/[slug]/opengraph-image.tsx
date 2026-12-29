import { notFound } from "next/navigation"

import { getFieldNotes } from "@/lib/catalog"
import { shareImage } from "@/lib/share-image"

export const alt = "The field note's title, its summary and its date, on a Spotcheck UI card."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// "8 Nov 2026": short, so a long address still fits beside it.
const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

export function generateStaticParams() {
  return getFieldNotes().map(({ slug }) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const entry = getFieldNotes().find((note) => note.slug === slug)
  if (!entry) notFound()

  const { title, description, date } = entry.page.data
  return shareImage({
    section: `Field notes · ${entry.no}`,
    kicker: "Field note",
    title,
    description,
    address: `spotcheckui.com/field-notes/${slug}`,
    tag: DATE.format(new Date(`${date}T00:00:00Z`)),
  })
}
