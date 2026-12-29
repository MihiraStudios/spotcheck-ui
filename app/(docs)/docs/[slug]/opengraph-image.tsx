import { notFound } from "next/navigation"

import { getGuides } from "@/lib/catalog"
import { shareImage } from "@/lib/share-image"

export const alt = "The docs page's title and what it covers, on a Spotcheck UI card."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return getGuides().map(({ slug }) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const entry = getGuides().find((guide) => guide.slug === slug)
  if (!entry) notFound()

  const { title, description } = entry.page.data
  return shareImage({
    section: `Docs · ${entry.no}`,
    kicker: "React components for shadcn/ui",
    title,
    description,
    address: `spotcheckui.com/docs/${slug}`,
    tag: "Docs",
  })
}
