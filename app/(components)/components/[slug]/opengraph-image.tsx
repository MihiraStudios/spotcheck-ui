import { notFound } from "next/navigation"

import { GROUPS, getComponents } from "@/lib/catalog"
import { shareImage } from "@/lib/share-image"

export const alt = "The component's name, what it does and the engine it's built on, on a Spotcheck UI card."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export function generateStaticParams() {
  return getComponents().map(({ slug }) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const entry = getComponents().find((component) => component.slug === slug)
  if (!entry) notFound()

  const { title, description, engine, group } = entry.page.data
  const groupName = GROUPS.find(({ id }) => id === group)?.name ?? group
  return shareImage({
    section: `Components · ${groupName} · ${entry.no}`,
    kicker: `React ${group === "screens" ? "block" : "component"} for shadcn/ui`,
    title,
    description,
    address: `spotcheckui.com/components/${slug}`,
    tag: engine,
  })
}
