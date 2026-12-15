import * as React from "react"

import { cn } from "@/lib/utils"

const TONES = { live: "bg-accent-ink", ok: "bg-(--ok)", warn: "bg-(--warn)", bad: "bg-(--bad)", idle: "bg-(--mute)" }

type PingDotProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** Read out as the status and printed beside the dot. */
  label: string
  tone?: keyof typeof TONES
  /** Rings out from the dot while true. Off under reduced motion. */
  live?: boolean
}

export function PingDot({ label, tone = "live", live = false, className, ...props }: PingDotProps) {
  return (
    <span
      role="status"
      className={cn("inline-flex items-center gap-2 font-(family-name:--f-mono) text-[11px] tracking-[.08em] uppercase", className)}
      {...props}
    >
      <span aria-hidden className="relative inline-flex size-2 flex-none">
        {live ? <span className={cn("absolute inset-0 animate-ping motion-reduce:hidden", TONES[tone])} /> : null}
        <span className={cn("relative inline-flex size-2", TONES[tone])} />
      </span>
      {label}
    </span>
  )
}
