import type { Metadata } from "next"
import Link from "next/link"

import { PageTitle } from "@/components/site/page-title"
import { getComponents } from "@/lib/catalog"
import { CHANGE_LABEL, CHANGELOG } from "@/lib/changelog"
import { formatNoteDate } from "@/lib/field-notes"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Changelog",
  description: "Every Spotcheck UI release, newest first: new parts, updates and reworks.",
  path: "/changelog",
})

export default function ChangelogPage() {
  const parts = new Map(getComponents().map(({ slug, page }) => [slug, page.data]))
  return (
    <>
      <PageTitle trail={[{ label: "Changelog" }]} title="Changelog">
        Every release, newest first.
      </PageTitle>
      {CHANGELOG.map((entry) => (
        <section
          key={entry.date}
          aria-labelledby={`release-${entry.date}`}
          className="border-ink grid border-b-(length:--rule) md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div className="border-ink border-b-(length:--rule) p-5 md:border-r-(length:--rule) md:border-b-0 md:p-6">
            <span className="spotcheck-label">
              <time dateTime={entry.date}>{formatNoteDate(entry.date)}</time> · {entry.items.length}{" "}
              {entry.items.length === 1 ? "part" : "parts"}
            </span>
            <h2
              id={`release-${entry.date}`}
              className="spotcheck-display mt-3 text-[clamp(36px,4.2vw,56px)] leading-[.92] text-balance"
            >
              {entry.title}
            </h2>
            <p className="mt-2.5 max-w-[52ch] text-pretty">{entry.summary}</p>
          </div>
          <ul className="columns-1 gap-0 sm:columns-2">
            {entry.items.map((item) => {
              const part = parts.get(item.slug)
              return (
                <li
                  key={item.slug}
                  className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-dashed border-[color-mix(in_srgb,var(--ink)_22%,transparent)] px-5 py-2.5 font-(family-name:--f-mono) text-[13.5px]"
                >
                  <Link href={`/components/${item.slug}`} className="underline-offset-3 hover:underline">
                    {part?.title ?? item.slug}
                    {part?.tier === "pro" ? <span className="text-mute"> · Pro</span> : null}
                  </Link>
                  <span className="text-mute text-[11px] tracking-[.1em] uppercase">{CHANGE_LABEL[item.change]}</span>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
