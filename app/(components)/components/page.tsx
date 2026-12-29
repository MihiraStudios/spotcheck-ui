import type { Metadata } from "next"
import Link from "next/link"

import { HeroTerrain } from "@/components/landing/hero-terrain"
import { Breadcrumb } from "@/components/site/page-title"
import { GroupJumpMenu } from "@/components/site/group-jump-menu"
import { PartPreview } from "@/components/site/part-preview"
import { CORE_SUBGROUPS, GROUPS, getComponents } from "@/lib/catalog"
import { pageMetadata } from "@/lib/seo"

const GROUP_LINK =
  "border-ink hover:bg-accent-ink hover:text-on-accent flex min-h-11 flex-none items-center gap-1.5 border-r-(length:--rule) px-3.5 font-(family-name:--f-mono) text-xs tracking-[.08em] uppercase"

export const metadata: Metadata = pageMetadata({
  title: "Components: free React components for shadcn/ui",
  description: "Every Spotcheck UI component: AI review interfaces, core primitives, springs, motion, timelines and WebGL. Free React components for shadcn/ui and Tailwind CSS, each with its motion engine.",
  path: "/components",
  shareTitle: "Components",
  shareDescription: "Every Spotcheck component, with its group and motion engine.",
})

export default function ComponentsPage() {
  const components = getComponents()
  const groups = GROUPS.map((group) => ({
    ...group,
    members: components.filter(({ page }) => page.data.group === group.id),
  })).filter((group) => group.members.length > 0)

  return (
    <>
      <section
        aria-labelledby="page-title"
        className="border-ink bg-paper relative h-60 cursor-crosshair overflow-hidden border-b-(length:--rule) md:h-80"
      >
        <HeroTerrain label="Bar Terrain, a 3D bar field" />
        <div aria-hidden className="landing-shade pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-6 md:px-8">
          <div className="pointer-events-auto w-fit">
            <Breadcrumb trail={[{ label: "Components" }]} />
          </div>
          <h1 id="page-title" className="spotcheck-display mt-3.5 text-[clamp(52px,8.4vw,124px)] leading-[.88]">
            {components.length} parts. Pick one.
          </h1>
        </div>
      </section>

      <nav
        aria-label="Groups"
        className="border-ink bg-paper sticky top-[58px] z-20 flex overflow-x-auto border-b-(length:--rule) [scrollbar-width:none]"
      >
        {groups.map((group) =>
          group.id === "core" ? (
            <GroupJumpMenu
              key={group.id}
              className={GROUP_LINK}
              group={{ id: group.id, name: group.name, count: group.members.length }}
              sets={CORE_SUBGROUPS.map((set) => ({
                id: set.id,
                name: set.name,
                count: group.members.filter(({ page }) => page.data.subgroup === set.id).length,
              })).filter((set) => set.count > 0)}
            />
          ) : (
            <a key={group.id} href={`#${group.id}`} className={GROUP_LINK}>
              {group.name}
              <span className="opacity-60">{group.members.length}</span>
            </a>
          ),
        )}
      </nav>

      {groups.map((group) => (
        <section key={group.id} id={group.id} aria-labelledby={`group-${group.id}`} className="scroll-mt-[104px]">
          <div className="border-ink flex flex-col items-start justify-between gap-2.5 border-b-(length:--rule) px-4 pt-9 pb-3 md:flex-row md:items-end md:px-8 md:pt-11">
            <h2 id={`group-${group.id}`} className="spotcheck-display text-[clamp(44px,5.6vw,84px)] leading-[.85]">
              {group.name}
            </h2>
            <p className="text-mute max-w-[40ch] text-[15px] md:text-right">{group.blurb}</p>
          </div>
          {group.id === "core" ? (
            <CoreSubgroups members={group.members} />
          ) : (
            <PartGrid members={group.members} />
          )}
        </section>
      ))}
    </>
  )
}

type Member = ReturnType<typeof getComponents>[number]

function PartGrid({ members, heading = "h3" }: { members: Member[]; heading?: "h3" | "h4" }) {
  const Title = heading
  return (
    <div className="overflow-hidden">
      <div className="-mr-(--rule) grid grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
        {members.map(({ slug, page }, index) => (
          <Link
            key={slug}
            href={`/components/${slug}`}
            className="group/part border-ink flex min-w-0 flex-col border-r-(length:--rule) border-b-(length:--rule)"
          >
            <PartPreview slug={slug} seed={index} />
            <div className="flex grow flex-col gap-1 border-t border-dashed border-[color-mix(in_srgb,var(--ink)_22%,transparent)] px-3 py-2.5 md:px-4">
              <div className="flex items-baseline justify-between gap-3">
                <Title className="group-hover/part:text-accent-ink text-base leading-tight font-bold">{page.data.title}</Title>
                <span className="spotcheck-label hidden whitespace-nowrap md:inline">{page.data.engine}</span>
              </div>
              <p className="text-mute line-clamp-2 text-[13px] leading-snug text-pretty">{page.data.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

/** Core is the largest group, so it's split into smaller sets. The Core link in the sticky bar jumps to each. */
function CoreSubgroups({ members }: { members: Member[] }) {
  const sets = CORE_SUBGROUPS.map((set) => ({
    ...set,
    members: members.filter(({ page }) => page.data.subgroup === set.id),
  })).filter((set) => set.members.length > 0)

  return (
    <>
      {sets.map((set) => (
        <section key={set.id} id={`core-${set.id}`} aria-labelledby={`core-${set.id}-title`} className="scroll-mt-[104px]">
          <div className="border-ink bg-wash flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b-(length:--rule) px-4 py-2.5 md:px-8">
            <h3 id={`core-${set.id}-title`} className="spotcheck-heading text-xl leading-none">
              {set.name}
            </h3>
            <span className="spotcheck-label tabular-nums">{set.members.length}</span>
            <p className="text-mute text-sm">{set.blurb}</p>
          </div>
          <PartGrid members={set.members} heading="h4" />
        </section>
      ))}
    </>
  )
}
