import { Separator as BaseSeparator } from "@base-ui/react/separator"

import { cn } from "@/lib/utils"

type SeparatorProps = Omit<BaseSeparator.Props, "className"> & {
  /** Printed in the middle of a horizontal rule, such as "Earlier runs". */
  label?: string
  /** A dashed rule, for a softer break. */
  dashed?: boolean
  className?: string
}

export function Separator({ orientation = "horizontal", label, dashed = false, className, ...props }: SeparatorProps) {
  const line = cn("border-ink", dashed && "border-dashed")

  if (label && orientation === "horizontal") {
    return (
      <BaseSeparator
        orientation="horizontal"
        aria-label={label}
        className={cn("flex min-w-0 items-center gap-3", className)}
        {...props}
      >
        <span aria-hidden className={cn(line, "flex-1 border-t-(length:--rule)")} />
        <span aria-hidden className="spotcheck-label">
          {label}
        </span>
        <span aria-hidden className={cn(line, "flex-1 border-t-(length:--rule)")} />
      </BaseSeparator>
    )
  }

  return (
    <BaseSeparator
      orientation={orientation}
      className={cn(
        line,
        orientation === "vertical"
          ? "w-0 self-stretch border-l-(length:--rule)"
          : "h-0 w-full border-t-(length:--rule)",
        className,
      )}
      {...props}
    />
  )
}
