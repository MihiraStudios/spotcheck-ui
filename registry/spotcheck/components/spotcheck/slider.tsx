"use client"

import { Slider as BaseSlider } from "@base-ui/react/slider"

import { cn } from "@/lib/utils"

type SliderValue = number | readonly number[]

type SliderProps<Value extends SliderValue> = Omit<
  BaseSlider.Root.Props<Value>,
  "className" | "children" | "render" | "format" | "orientation"
> & {
  /** Names the slider and prints above the track. */
  label: string
  /** Values to mark and print under the track. Defaults to the two ends. */
  marks?: number[]
  /** Formats the readout, the marks and what screen readers hear. Pass it from a client component. */
  format?: (value: number) => string
  /** Names each thumb of a range, such as ["Min", "Max"]. Prefixed with the label. */
  thumbLabels?: [string, string]
  className?: string
}

function decimalsOf(step: number) {
  return (String(step).split(".")[1] ?? "").length
}

/** Where a value sits along the track, from 0 to 100. */
export function markPercent(value: number, min: number, max: number) {
  if (max === min) return 0
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
}

/** The readout for one value or a range, such as "0.20 – 0.80". */
export function sliderReadout(values: readonly number[], format: (value: number) => string) {
  return values.map(format).join(" – ")
}

/** A plain slider for one value or a range. For named stops with spring detents, use DetentSlider. */
export function Slider<Value extends SliderValue>({
  label,
  min = 0,
  max = 100,
  step = 1,
  largeStep = step * 10,
  marks = [min, max],
  format,
  thumbLabels = ["Min", "Max"],
  value,
  defaultValue,
  className,
  ...props
}: SliderProps<Value>) {
  const show = format ?? ((v: number) => v.toFixed(decimalsOf(step)))
  const initial = value ?? defaultValue
  const thumbs = Array.isArray(initial) ? initial.length : 1
  const range = thumbs > 1

  return (
    <BaseSlider.Root
      min={min}
      max={max}
      step={step}
      largeStep={largeStep}
      value={value}
      defaultValue={defaultValue}
      className={cn("flex w-full min-w-0 flex-col gap-2 font-(family-name:--f-body)", className)}
      {...props}
    >
      <div className="flex items-baseline justify-between gap-3">
        <BaseSlider.Label className="spotcheck-label">{label}</BaseSlider.Label>
        <BaseSlider.Value className="text-ink font-(family-name:--f-mono) text-[13px] font-semibold tabular-nums">
          {(_, values) => sliderReadout(values, show)}
        </BaseSlider.Value>
      </div>
      <BaseSlider.Control className="relative mx-2 flex h-8 cursor-pointer touch-none items-center select-none data-disabled:cursor-not-allowed data-disabled:opacity-45">
        <BaseSlider.Track className="bg-ink relative h-0.5 w-full">
          {marks.map((mark) => (
            <i
              key={mark}
              aria-hidden
              className="bg-ink absolute top-1/2 -ml-px h-2.5 w-0.5 -translate-y-1/2"
              style={{ left: `${markPercent(mark, min, max)}%` }}
            />
          ))}
          <BaseSlider.Indicator className="bg-accent-ink absolute top-1/2 h-2 -translate-y-1/2" />
          {Array.from({ length: thumbs }, (_, index) => (
            <BaseSlider.Thumb
              key={index}
              index={index}
              getAriaLabel={range ? (i) => `${label} ${thumbLabels[i] ?? i + 1}` : undefined}
              getAriaValueText={(_formatted, v) => show(v)}
              className="bg-ink border-paper has-[:focus-visible]:bg-accent-ink has-[:focus-visible]:outline-accent-ink data-dragging:bg-accent-ink size-4 border-(length:--rule) shadow-[0_0_0_var(--rule)_var(--ink)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4"
            />
          ))}
        </BaseSlider.Track>
      </BaseSlider.Control>
      <div aria-hidden className="text-mute relative mx-2 h-4 font-(family-name:--f-mono) text-[10.5px] tabular-nums">
        {marks.map((mark, index) => (
          <span
            key={mark}
            className={cn(
              "absolute whitespace-nowrap",
              index === 0 && markPercent(mark, min, max) === 0
                ? "-translate-x-0"
                : index === marks.length - 1 && markPercent(mark, min, max) === 100
                  ? "-translate-x-full"
                  : "-translate-x-1/2",
            )}
            style={{ left: `${markPercent(mark, min, max)}%` }}
          >
            {show(mark)}
          </span>
        ))}
      </div>
    </BaseSlider.Root>
  )
}
