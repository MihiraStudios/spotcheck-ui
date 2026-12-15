import { PingDot } from "@/registry/spotcheck/components/spotcheck/ping-dot"

export function PingDotDemo() {
  return (
    <div className="flex flex-col gap-3">
      <PingDot label="Eval run 418 · grading" live />
      <PingDot label="Deploy · healthy" tone="ok" />
      <PingDot label="Rate limit · 82% used" tone="warn" />
      <PingDot label="Agent loop · stopped at step 31" tone="bad" />
      <PingDot label="Nightly batch · queued" tone="idle" />
    </div>
  )
}
