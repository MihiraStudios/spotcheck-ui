import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { JsonLd } from "@/components/site/json-ld"
import { mdxComponents } from "@/components/site/mdx"
import { PageTitle } from "@/components/site/page-title"
import { getFieldNotes } from "@/lib/catalog"
import { formatNoteDate } from "@/lib/field-notes"
import { fieldNoteJsonLd, pageMetadata } from "@/lib/seo"

type Params = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return getFieldNotes().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const entry = getFieldNotes().find((note) => note.slug === slug)
  if (!entry) return {}
  const { title, description, date } = entry.page.data
  return pageMetadata({ title, description, path: `/field-notes/${slug}`, type: "article", publishedTime: date })
}

export default async function FieldNotePage({ params }: Params) {
  const { slug } = await params
  const entry = getFieldNotes().find((note) => note.slug === slug)
  if (!entry) notFound()

  const Body = entry.page.data.body

  return (
    <article>
      <JsonLd data={fieldNoteJsonLd({ ...entry.page.data, slug })} />
      <PageTitle
        trail={[{ label: "Field notes", href: "/field-notes" }, { label: entry.page.data.title }]}
        title={entry.page.data.title}
        centered
      >
        {entry.page.data.description}
      </PageTitle>
      <div className="px-4 py-6 md:px-8">
        <div className="mx-auto max-w-[68ch] min-w-0">
          <p className="spotcheck-label mb-5 text-center">
            {entry.no} · <time dateTime={entry.page.data.date}>{formatNoteDate(entry.page.data.date)}</time>
          </p>
          <Body components={mdxComponents} />
        </div>
      </div>
    </article>
  )
}
