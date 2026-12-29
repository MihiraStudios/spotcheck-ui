import type { Metadata } from "next"

import { PageTitle } from "@/components/site/page-title"
import { RoadmapColumns } from "@/components/site/roadmap-columns"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Roadmap",
  description: "What Spotcheck UI has shipped, what's next and what comes later.",
  path: "/roadmap",
})

export default function RoadmapPage() {
  return (
    <>
      <PageTitle trail={[{ label: "Roadmap" }]} title="What's next" />
      <RoadmapColumns notes />
    </>
  )
}
