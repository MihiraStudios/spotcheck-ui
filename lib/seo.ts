import type { Metadata } from "next"

import { CHANGELOG } from "@/lib/changelog"
import { repoUrl } from "@/lib/site"

/**
 * The address search engines should list. Canonical links, the sitemap and structured data always
 * point here, whichever host or preview build serves the page, so a copy of the site on another
 * address never competes with the real one in search results.
 */
export const productionUrl = "https://spotcheckui.com"

export const SITE_NAME = "Spotcheck UI"

/** The plain line for the home page and for search results that show the whole site. */
export const SITE_DESCRIPTION =
  "Open source React components for shadcn/ui: interfaces for reviewing AI work, motion, springs and 3D. Free under the MIT licence, installed with the shadcn CLI."

/**
 * Whether this build is a preview that search engines should skip. Any host can say so with
 * SPOTCHECK_DEPLOYMENT=preview; Vercel's own VERCEL_ENV still counts while the site is there.
 * With neither set, the site is indexed: forgetting a variable on a new host must never take the
 * real site out of search results. Canonical links point at productionUrl either way.
 */
export function isPreviewDeployment() {
  return (process.env.SPOTCHECK_DEPLOYMENT ?? process.env.VERCEL_ENV) === "preview"
}

export function absoluteUrl(path: string) {
  return path === "/" ? productionUrl : `${productionUrl}${path}`
}

type PageMetadata = {
  /** The page's title in search results, before " · Spotcheck UI". */
  title: string
  /** The meta description search engines show under the title. */
  description: string
  /** The site path, such as "/components/accordion". */
  path: string
  /** The title on a shared link card, before " · Spotcheck UI"; defaults to the search title. */
  shareTitle?: string
  /** The whole title, with no " · Spotcheck UI" after it (the home page). */
  absoluteTitle?: boolean
  /** The line on a shared link card; defaults to the description. */
  shareDescription?: string
  type?: "website" | "article"
  publishedTime?: string
}

/**
 * Metadata for one page: title, description, canonical link and the Open Graph and X card text.
 * Next replaces a parent's openGraph object rather than merging it, so the site name goes in here.
 * Share images come from the opengraph-image files next to each page, or the site's own image.
 */
export function pageMetadata({
  title,
  description,
  path,
  shareTitle,
  shareDescription,
  absoluteTitle = false,
  type = "website",
  publishedTime,
}: PageMetadata): Metadata {
  const url = absoluteUrl(path)
  // The layout's "%s · Spotcheck UI" template covers <title> only, so the card titles add it here.
  const cardTitle = absoluteTitle ? title : `${shareTitle ?? title} · ${SITE_NAME}`
  const cardDescription = shareDescription ?? description
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      siteName: SITE_NAME,
      url,
      title: cardTitle,
      description: cardDescription,
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: { card: "summary_large_image", title: cardTitle, description: cardDescription },
  }
}

const ENGINE_PHRASES: Record<string, string> = {
  CSS: "built with CSS alone",
  SVG: "drawn in SVG",
  React: "built with React alone",
  rAF: "animated with requestAnimationFrame",
}

/** "built on Base UI", "built with CSS alone": how a component's engine reads in a sentence. */
export function enginePhrase(engine: string) {
  return ENGINE_PHRASES[engine] ?? `built on ${engine}`
}

type ComponentFacts = { title: string; description: string; engine: string; group: string }

/** "Accordion: React component for shadcn", the words people search for. Screens are blocks. */
export function componentSearchTitle({ title, group }: ComponentFacts) {
  return `${title}: React ${group === "screens" ? "block" : "component"} for shadcn`
}

/**
 * The component's own line, then a plain sentence with the words a search matches on:
 * "Stacked sections that open one at a time, ruled off like a ledger. A free Accordion component
 * for React, Tailwind CSS and shadcn/ui, built on Base UI."
 */
export function componentSearchDescription({ title, description, engine, group }: ComponentFacts) {
  const what = group === "screens" ? "block" : "component"
  return `${description} A free ${title} ${what} for React, Tailwind CSS and shadcn/ui, ${enginePhrase(engine)}.`
}

/** Search titles and descriptions for the docs, where the page's own short ones say too little. */
const GUIDES: Record<string, { title: string; description: string }> = {
  installation: {
    title: "Installation: add React components to a shadcn/ui project",
    description:
      "Add Spotcheck UI's free React components to a project that already uses shadcn/ui and Tailwind CSS v4: what you need, and the one shadcn command that installs a part.",
  },
  theming: {
    title: "Theming: dark mode, skins and design tokens",
    description:
      "Connect Spotcheck UI's React components to your app's dark mode, choose one of three skins, and change the design tokens: the CSS variables every part reads.",
  },
}

export function guideSearchTitle(slug: string, title: string) {
  return GUIDES[slug]?.title ?? title
}

export function guideSearchDescription(slug: string, description: string) {
  return GUIDES[slug]?.description ?? description
}

/**
 * The day a component last changed: its release, or a later changelog entry that updated it.
 * The sitemap gives this to search engines as lastModified.
 */
export function componentLastModified(slug: string, released: string) {
  const updates = CHANGELOG.filter((entry) => entry.items.some((item) => item.slug === slug)).map((entry) => entry.date)
  return [released, ...updates].toSorted().at(-1) ?? released
}

/** The newest changelog date: the day the catalogue, the home page and the changelog last changed. */
export function latestReleaseDate() {
  return CHANGELOG[0]?.date
}

type JsonLd = Record<string, unknown>

const websiteRef = { "@type": "WebSite", name: SITE_NAME, url: productionUrl }

export function websiteJsonLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: "Spotcheck",
    url: productionUrl,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
  }
}

type ComponentJsonLd = ComponentFacts & { slug: string; released: string; modified: string }

export function componentJsonLd({ slug, title, description, engine, group, released, modified }: ComponentJsonLd): JsonLd {
  const url = absoluteUrl(`/components/${slug}`)
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: title,
    description: componentSearchDescription({ title, description, engine, group }),
    url,
    codeRepository: repoUrl,
    programmingLanguage: [
      { "@type": "ComputerLanguage", name: "TypeScript" },
      { "@type": "ComputerLanguage", name: "CSS" },
    ],
    runtimePlatform: "React",
    license: "https://opensource.org/licenses/MIT",
    isAccessibleForFree: true,
    keywords: ["React", "shadcn/ui", "Tailwind CSS", engine, title].join(", "),
    datePublished: released,
    dateModified: modified,
    isPartOf: websiteRef,
  }
}

type ArticleJsonLd = { slug: string; title: string; description: string; date: string }

export function fieldNoteJsonLd({ slug, title, description, date }: ArticleJsonLd): JsonLd {
  const url = absoluteUrl(`/field-notes/${slug}`)
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    url,
    mainEntityOfPage: url,
    datePublished: date,
    inLanguage: "en",
    isPartOf: websiteRef,
    publisher: { "@type": "Organization", name: SITE_NAME, url: productionUrl },
  }
}
