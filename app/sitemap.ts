import type { MetadataRoute } from "next"

import { getComponents, getFieldNotes, getGuides } from "@/lib/catalog"
import { absoluteUrl, componentLastModified, latestReleaseDate } from "@/lib/seo"

// lastModified is given only where the site knows the day a page changed: a component's release or
// latest update, a field note's date, and the newest release for the pages that list them. Search
// engines trust lastModified only while it stays accurate, so the other pages go without it.
export default function sitemap(): MetadataRoute.Sitemap {
  const components = getComponents()
  const notes = getFieldNotes()
  const latestRelease = latestReleaseDate()
  const latestNote = notes.map(({ page }) => page.data.date).toSorted().at(-1)

  const page = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] =>
    lastModified ? { url: absoluteUrl(path), lastModified } : { url: absoluteUrl(path) }

  return [
    page("/", latestRelease),
    page("/components", latestRelease),
    page("/docs"),
    page("/roadmap"),
    page("/changelog", latestRelease),
    page("/compare"),
    page("/support"),
    page("/field-notes", latestNote),
    ...components.map(({ slug, page: { data } }) => page(`/components/${slug}`, componentLastModified(slug, data.released))),
    ...getGuides().map(({ slug }) => page(`/docs/${slug}`)),
    ...notes.map(({ slug, page: { data } }) => page(`/field-notes/${slug}`, data.date)),
  ]
}
