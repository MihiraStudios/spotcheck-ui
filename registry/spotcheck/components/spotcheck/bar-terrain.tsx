"use client"

import * as React from "react"
import { useFrame, useThree } from "@react-three/fiber"
import {
  BoxGeometry,
  Color,
  Fog,
  type InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
} from "three"

import { GlStage } from "@/registry/spotcheck/components/spotcheck/gl-stage"
import { useGlPalette } from "@/registry/spotcheck/hooks/use-gl-palette"
import { useReducedMotion } from "@/registry/spotcheck/hooks/use-reduced-motion"
import { cn } from "@/lib/utils"

const SPACING = 0.6
const BAR_WIDTH = 0.82
const POINTER_EASE = 0.1
const LIFT_EASE = 0.06
const COLOR_HEIGHT = 1.5
const AUTO_PICK_SECONDS = 3
const AUTO_REST_SECONDS = 0.7
const AUTO_PICK_TRIES = 24
// The bars keep moving while one is picked, so a pick is checked at this many moments of its time up.
const PICK_LOOKAHEAD_STEPS = 8
// Skips the first frames, which are slow on every device, then judges on the median so one hitch doesn't count.
const PACE_SKIP_FRAMES = 5
const PACE_SAMPLES = 7
const SLOW_FRAME_SECONDS = 1 / 15
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i
const PALETTE_TOKENS = ["--ink", "--wash", "--accent-ink", "--paper"] as const
const CAMERA: TerrainCamera = { fov: 26, position: [12.5, 11, 13.5], near: 0.1, far: 200 }
const LOOK_AT: [number, number, number] = [0, 0.9, 0]

/** True when the browser draws WebGL on the CPU, because there's no usable graphics card. */
export function usesSoftwareRenderer(context: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = context.getExtension("WEBGL_debug_renderer_info")
  return Boolean(info) && SOFTWARE_RENDERER.test(String(context.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? 0)))
}

export type TerrainCamera = { fov: number; position: [x: number, y: number, z: number]; near?: number; far?: number }
export type HeightSource = (col: number, row: number, time: number) => number

const defaultSource: HeightSource = (col, row, time) =>
  0.12 + 1.7 * Math.pow(0.5 + 0.5 * Math.sin(col * 0.36 + time * 0.8) * Math.cos(row * 0.47 - time * 0.55), 2.4)

/** Where the lifted bar is. `x` and `y` are pixels inside the stage. */
export type BarPick = { col: number; row: number; x: number; y: number; strength: number }

/** Pixels from each edge of the stage that an automatic pick's lifted tip stays clear of. */
export type PickInset = { top?: number; right?: number; bottom?: number; left?: number }

type Pointer = { x: number; y: number; over: boolean }
type Palette = Record<(typeof PALETTE_TOKENS)[number], string>

type FieldProps = {
  cols: number
  rows: number
  source: HeightSource
  radius: number
  lift: number
  still: boolean
  palette: Palette | null
  pointer: React.RefObject<Pointer>
  peak?: number
  fade?: { near: number; far: number }
  autoPick: boolean
  pickInset?: PickInset
  onPick?: (pick: BarPick | null) => void
  onSlow?: () => void
}

function Field({ cols, rows, source, radius, lift, still, palette, pointer, peak, fade, autoPick, pickInset, onPick, onSlow }: FieldProps) {
  const mesh = React.useRef<InstancedMesh>(null)
  const invalidate = useThree((state) => state.invalidate)
  const scene = useThree((state) => state.scene)
  const gl = useThree((state) => state.gl)

  const [geometry, material] = React.useMemo(() => {
    const box = new BoxGeometry(SPACING * BAR_WIDTH, 1, SPACING * BAR_WIDTH)
    box.translate(0, 0.5, 0)
    return [box, new MeshLambertMaterial({ color: 0xffffff })] as const
  }, [])

  const scratch = React.useMemo(
    () => ({
      dummy: new Object3D(),
      color: new Color(),
      ink: new Color(),
      accent: new Color(),
      wash: new Color(),
      ray: new Raycaster(),
      ndc: new Vector2(),
      floor: new Plane(new Vector3(0, 1, 0), 0),
      hit: new Vector3(),
      tip: new Vector3(),
      bump: { x: 0, z: 0, target: { x: 0, z: 0 }, amount: 0, placed: false },
      auto: { on: false, next: 1.5 },
      pace: { frames: 0, samples: [] as number[] },
    }),
    [],
  )

  React.useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  React.useEffect(() => {
    if (!palette) return
    scratch.ink.set(palette["--ink"])
    scratch.accent.set(palette["--accent-ink"])
    scratch.wash.set(palette["--wash"])
    scene.fog = fade ? new Fog(palette["--paper"], fade.near, fade.far) : null
    invalidate()
  }, [fade, invalidate, palette, scene, scratch])

  React.useEffect(() => {
    if (onSlow && usesSoftwareRenderer(gl.getContext())) onSlow()
  }, [gl, onSlow])

  React.useEffect(() => {
    if (!still) return
    onPick?.(null)
    invalidate()
  }, [invalidate, onPick, still])

  const center = (cols: number, index: number) => (index - (cols - 1) / 2) * SPACING
  const nearest = (cols: number, value: number) => Math.max(0, Math.min(cols - 1, Math.round(value / SPACING + (cols - 1) / 2)))

  useFrame(({ camera, clock, size }, delta) => {
    const bars = mesh.current
    if (!bars) return

    if (onSlow && !still) {
      const { pace } = scratch
      pace.frames += 1
      if (pace.frames > PACE_SKIP_FRAMES) pace.samples.push(delta)
      if (pace.samples.length === PACE_SAMPLES) {
        const median = [...pace.samples].sort((a, b) => a - b)[Math.floor(PACE_SAMPLES / 2)] ?? 0
        if (median > SLOW_FRAME_SECONDS) onSlow()
        scratch.pace = { frames: PACE_SKIP_FRAMES, samples: [] }
      }
    }

    const { dummy, color, ink, accent, wash, ray, ndc, floor, hit, tip, bump, auto } = scratch
    const time = still ? 0 : clock.elapsedTime
    const over = pointer.current.over && !still

    // The floor point under a spot on screen, snapped to a bar when picks are shown.
    const floorAt = (x: number, y: number) => {
      ndc.set(x, y)
      ray.setFromCamera(ndc, camera)
      if (!ray.ray.intersectPlane(floor, hit)) return null
      return onPick || autoPick ? { x: center(cols, nearest(cols, hit.x)), z: center(rows, nearest(rows, hit.z)) } : { x: hit.x, z: hit.z }
    }
    const place = (target: { x: number; z: number }) => {
      bump.target = target
      if (!bump.placed) Object.assign(bump, { ...target, placed: true })
    }
    // How many pixels a bar's fully lifted tip could land outside the stage, less the inset, while it's picked.
    const overshoot = (target: { x: number; z: number }) => {
      const col = nearest(cols, target.x)
      const row = nearest(rows, target.z)
      let tallest = 0
      for (let step = 0; step <= PICK_LOOKAHEAD_STEPS; step++) {
        tallest = Math.max(tallest, source(col, row, time + (step / PICK_LOOKAHEAD_STEPS) * (AUTO_PICK_SECONDS + 1)))
      }
      const height = tallest + lift
      tip.set(target.x, height, target.z).project(camera)
      const x = ((tip.x + 1) / 2) * size.width
      const y = ((1 - tip.y) / 2) * size.height
      const { top = 0, right = 0, bottom = 0, left = 0 } = pickInset ?? {}
      return Math.max(0, top - y) + Math.max(0, y - (size.height - bottom)) + Math.max(0, left - x) + Math.max(0, x - (size.width - right))
    }

    if (over) {
      const target = floorAt(pointer.current.x, pointer.current.y)
      if (target) place(target)
      Object.assign(auto, { on: false, next: time + AUTO_PICK_SECONDS })
    } else if (autoPick && !still && time > auto.next) {
      auto.on = !auto.on
      auto.next = time + (auto.on ? AUTO_PICK_SECONDS : AUTO_REST_SECONDS)
      if (auto.on) {
        bump.placed = false
        // Tries a few spots and keeps the one whose lifted tip, and anything drawn at it, fits best.
        let best: { x: number; z: number } | null = null
        let bestMiss = Infinity
        for (let attempt = 0; attempt < AUTO_PICK_TRIES && bestMiss > 0; attempt++) {
          const target = floorAt(0.05 + Math.random() * 0.75, -0.25 + Math.random() * 0.75)
          if (!target) continue
          const miss = overshoot(target)
          if (miss < bestMiss) [best, bestMiss] = [target, miss]
        }
        if (best) place(best)
      }
    }
    bump.x += (bump.target.x - bump.x) * POINTER_EASE
    bump.z += (bump.target.z - bump.z) * POINTER_EASE
    bump.amount += ((over || auto.on ? 1 : 0) - bump.amount) * LIFT_EASE
    if (bump.amount < 0.001) bump.placed = false

    for (let col = 0, index = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++, index++) {
        const x = (col - (cols - 1) / 2) * SPACING
        const z = (row - (rows - 1) / 2) * SPACING
        const height = source(col, row, time)
        const distance = (x - bump.x) ** 2 + (z - bump.z) ** 2
        const raised = Math.exp(-distance / radius) * lift * bump.amount

        dummy.position.set(x, 0, z)
        dummy.scale.set(1, height + raised, 1)
        dummy.updateMatrix()
        bars.setMatrixAt(index, dummy.matrix)

        color.copy(wash).lerp(ink, Math.min(1, height / (peak ?? COLOR_HEIGHT)))
        if (peak) color.lerp(accent, Math.max(0, Math.min(1, (height - peak * 0.6) / (peak * 0.6))))
        if (raised > 0.25) color.lerp(accent, Math.min(1, raised / 1.8))
        bars.setColorAt(index, color)
      }
    }
    bars.instanceMatrix.needsUpdate = true
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true

    if (!onPick) return
    if (bump.amount < 0.02) return onPick(null)
    const col = nearest(cols, bump.x)
    const row = nearest(rows, bump.z)
    tip.set(bump.x, source(col, row, time) + lift * bump.amount, bump.z).project(camera)
    onPick({ col, row, x: ((tip.x + 1) / 2) * size.width, y: ((1 - tip.y) / 2) * size.height, strength: bump.amount })
  })

  return (
    <>
      <hemisphereLight args={[0xffffff, 0x555555, 1.2]} />
      <directionalLight position={[-5, 12, 6]} intensity={1.3} />
      <instancedMesh
        key={cols * rows}
        ref={mesh}
        args={[geometry, material, cols * rows]}
        frustumCulled={false}
      />
    </>
  )
}

type BarTerrainProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Bars along the long side. */
  cols?: number
  /** Bars along the short side. */
  rows?: number
  /** Height of a bar at a grid position and time in seconds. Pass it from a client component. */
  source?: HeightSource
  /** How wide the bump under the pointer spreads. */
  pointerRadius?: number
  /** How high the bump under the pointer rises. */
  pointerLift?: number
  /** Bars this tall turn the accent, and lower ones shade toward it. Off by default. */
  peak?: number
  /** Fades the far bars into the page. Distances are in scene units from the camera. */
  fade?: { near: number; far: number }
  /** The camera, for a wider view than the default. */
  camera?: TerrainCamera
  /** The point the camera faces. */
  lookAt?: [x: number, y: number, z: number]
  /** Lifts a bar every few seconds when nobody's pointing. */
  autoPick?: boolean
  /** Keeps an automatic pick's lifted tip this many pixels inside the stage, so a label drawn there stays in view. */
  pickInset?: PickInset
  /** Runs every frame with the lifted bar, or `null` when there isn't one. Snaps the bump to one bar. */
  onPick?: (pick: BarPick | null) => void
  /** Holds a still frame if the device can't keep up, so the page around it stays responsive. */
  pauseWhenSlow?: boolean
  /** Describes the data for screen readers. */
  label?: string
}

export function BarTerrain({
  cols = 30,
  rows = 16,
  source = defaultSource,
  pointerRadius = 1.6,
  pointerLift = 3.2,
  peak,
  fade,
  camera = CAMERA,
  lookAt = LOOK_AT,
  autoPick = false,
  pickInset,
  onPick,
  pauseWhenSlow = false,
  label = "3D bar field",
  className,
  ...props
}: BarTerrainProps) {
  const host = React.useRef<HTMLDivElement>(null)
  const pointer = React.useRef<Pointer>({ x: 0, y: 0, over: false })
  const reduced = useReducedMotion()
  const palette = useGlPalette(host, PALETTE_TOKENS)
  const [slow, setSlow] = React.useState(false)
  const onSlow = React.useCallback(() => setSlow(true), [])

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    pointer.current = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((event.clientY - rect.top) / rect.height) * 2 + 1,
      over: true,
    }
  }

  return (
    <GlStage
      ref={host}
      label={label}
      camera={camera}
      lookAt={lookAt}
      animate={!slow}
      data-paused={slow || undefined}
      className={cn("h-64 cursor-crosshair", className)}
      onPointerMove={onPointerMove}
      onPointerLeave={() => (pointer.current.over = false)}
      {...props}
    >
      <Field
        cols={cols}
        rows={rows}
        source={source}
        radius={pointerRadius}
        lift={pointerLift}
        still={reduced || slow}
        palette={palette}
        pointer={pointer}
        peak={peak}
        fade={fade}
        autoPick={autoPick}
        pickInset={pickInset}
        onPick={onPick}
        onSlow={pauseWhenSlow ? onSlow : undefined}
      />
    </GlStage>
  )
}
