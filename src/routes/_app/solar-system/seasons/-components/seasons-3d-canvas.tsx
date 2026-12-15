import { useEffect, useRef } from "react"
import { Pause, Play } from "lucide-react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import {
  CSS2DObject,
  CSS2DRenderer,
} from "three/addons/renderers/CSS2DRenderer.js"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { sandboxRayColor } from "@/lib/solar-system/tilt/orbit-sun-beams"
import { daylightHoursFor } from "@/lib/solar-system/tilt/day-length"
import {
  SEASONS_3D_EARTH_RADIUS,
  SEASONS_3D_MARKERS,
  seasons3dCamera,
  seasons3dDateDetail,
  seasons3dEarthPosition,
  seasons3dLatitudePoint,
  seasons3dLocalSun,
  seasons3dMonthName,
  seasons3dNoonPoint,
  seasons3dNorthPole,
  seasons3dOrbitPoints,
  seasons3dSubsolarLatitudeDeg,
  seasons3dSunDirection,
  type Seasons3dView,
} from "@/lib/solar-system/tilt/seasons-3d-math"
import { TILT_YEAR_DAYS } from "@/lib/solar-system/tilt/tilt-model"

const SUN_RADIUS = 0.62
const RAY_LATITUDES = [45, 0, -45] as const

const EARTH_VERTEX = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec2 vUv;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const EARTH_FRAGMENT = /* glsl */ `
  uniform sampler2D landMap;
  uniform vec3 sunDirection;
  uniform float showHeat;
  varying vec3 vWorldNormal;
  varying vec2 vUv;

  vec3 heatColor(float incidence) {
    vec3 directColor = vec3(0.976, 0.451, 0.086);
    vec3 midColor = vec3(0.984, 0.749, 0.141);
    vec3 indirectColor = vec3(0.220, 0.741, 0.973);
    if (incidence <= 26.0) {
      return mix(directColor, midColor, incidence / 26.0);
    }
    return mix(midColor, indirectColor, clamp((incidence - 26.0) / 32.0, 0.0, 1.0));
  }

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 sun = normalize(sunDirection);
    float facing = dot(normal, sun);
    float lit = smoothstep(-0.02, 0.14, facing);
    float incidence = acos(clamp(facing, -1.0, 1.0)) * 57.2957795;
    vec3 albedo = texture2D(landMap, vUv).rgb;
    vec3 shaded = albedo * (0.16 + 0.84 * lit);
    vec3 tinted = mix(shaded, heatColor(incidence), 0.7);
    gl_FragColor = vec4(mix(shaded, tinted, showHeat * lit), 1.0);
  }
`

function rayColor(incidenceDeg: number): THREE.Color {
  const css = sandboxRayColor(incidenceDeg)
  const match = /rgba\((\d+),(\d+),(\d+)/.exec(css)
  if (!match) return new THREE.Color("#fbbf24")
  return new THREE.Color(
    Number(match[1]) / 255,
    Number(match[2]) / 255,
    Number(match[3]) / 255
  )
}

function makeEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext("2d")
  if (!ctx) return new THREE.CanvasTexture(canvas)
  ctx.fillStyle = "#1d4f86"
  ctx.fillRect(0, 0, 1024, 512)
  const land = "#3f8f55"
  const dry = "#c4a15d"
  const blob = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    rotation: number,
    color: string
  ) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotation)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  blob(210, 150, 70, 48, -0.4, land)
  blob(250, 250, 34, 78, 0.3, land)
  blob(500, 150, 46, 34, 0.2, land)
  blob(530, 230, 54, 70, 0.1, dry)
  blob(700, 160, 120, 58, -0.15, land)
  blob(820, 300, 40, 26, 0.2, dry)
  ctx.fillStyle = "rgba(236,246,255,0.92)"
  ctx.fillRect(0, 0, 1024, 34)
  ctx.fillRect(0, 478, 1024, 34)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function makeSunGlow(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext("2d")
  if (!ctx) return new THREE.CanvasTexture(canvas)
  const glow = ctx.createRadialGradient(128, 128, 8, 128, 128, 128)
  glow.addColorStop(0, "rgba(255,248,220,1)")
  glow.addColorStop(0.22, "rgba(251,191,36,0.85)")
  glow.addColorStop(0.5, "rgba(249,115,22,0.28)")
  glow.addColorStop(1, "rgba(249,115,22,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 256, 256)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function labelElement(text: string, color: string): HTMLDivElement {
  const el = document.createElement("div")
  el.textContent = text
  el.style.color = color
  el.style.fontSize = "12px"
  el.style.fontWeight = "650"
  el.style.whiteSpace = "nowrap"
  el.style.pointerEvents = "none"
  el.style.textShadow = "0 1px 2px rgba(0,0,0,0.9)"
  return el
}

function disposeMaterial(material: THREE.Material) {
  if (material instanceof THREE.SpriteMaterial && material.map) {
    material.map.dispose()
  }
  material.dispose()
}

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    if (
      child instanceof THREE.Mesh ||
      child instanceof THREE.Line ||
      child instanceof THREE.Points
    ) {
      child.geometry.dispose()
      const material = child.material
      if (Array.isArray(material)) {
        for (const item of material) disposeMaterial(item)
      } else {
        disposeMaterial(material)
      }
    }
    if (child instanceof THREE.Sprite) disposeMaterial(child.material)
  })
}

function addRing(
  parent: THREE.Group,
  latitudeDeg: number,
  color: number,
  opacity: number,
  startDeg = 0,
  endDeg = 360
) {
  const span = endDeg - startDeg
  const steps = Math.max(12, Math.round(96 * (Math.abs(span) / 360)))
  const points: THREE.Vector3[] = []
  for (let i = 0; i <= steps; i += 1) {
    const angle = startDeg + (span * i) / steps
    const point = seasons3dLatitudePoint(
      latitudeDeg,
      angle,
      SEASONS_3D_EARTH_RADIUS * 1.015
    )
    points.push(new THREE.Vector3(point.x, point.y, point.z))
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color,
      transparent: opacity < 1,
      opacity,
    })
  )
  parent.add(line)
}

function clearGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]
    if (!child) break
    group.remove(child)
    disposeObject(child)
  }
}

function aimCylinder(
  mesh: THREE.Mesh,
  start: THREE.Vector3,
  end: THREE.Vector3
) {
  const delta = end.clone().sub(start)
  const len = delta.length()
  if (len < 1e-4) {
    mesh.visible = false
    return
  }
  mesh.visible = true
  mesh.scale.set(1, len, 1)
  mesh.position.copy(start).lerp(end, 0.5)
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    delta.multiplyScalar(1 / len)
  )
}

export function Seasons3dCanvas({
  day,
  tiltDeg,
  view,
  playing,
  showRays,
  showHeat,
  showRings,
  spinEarth,
  cameraRequest,
  onDayChange,
  onPlayingChange,
  onViewChange,
}: {
  day: number
  tiltDeg: number
  view: Seasons3dView
  playing: boolean
  showRays: boolean
  showHeat: boolean
  showRings: boolean
  spinEarth: boolean
  /** Bumps when a camera button is pressed, including the view that is already on. */
  cameraRequest: number
  onDayChange: (day: number) => void
  onPlayingChange: (playing: boolean) => void
  onViewChange: (view: Seasons3dView) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const propsRef = useRef({
    day,
    tiltDeg,
    view,
    showRays,
    showHeat,
    showRings,
    spinEarth,
    cameraRequest,
  })
  propsRef.current = {
    day,
    tiltDeg,
    view,
    showRays,
    showHeat,
    showRings,
    spinEarth,
    cameraRequest,
  }

  useEffect(() => {
    const host = frameRef.current
    if (!host) return

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.width = "100%"
    renderer.domElement.style.height = "100%"
    renderer.domElement.style.display = "block"
    renderer.domElement.style.touchAction = "none"

    const labelRenderer = new CSS2DRenderer()
    labelRenderer.domElement.style.position = "absolute"
    labelRenderer.domElement.style.inset = "0"
    labelRenderer.domElement.style.pointerEvents = "none"

    const scene = new THREE.Scene()
    scene.background = new THREE.Color("#020617")

    const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 120)
    const orbitPose = seasons3dCamera(
      "orbit",
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }
    )
    camera.position.set(
      orbitPose.position.x,
      orbitPose.position.y,
      orbitPose.position.z
    )

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = !reduced
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minDistance = 1.15
    controls.maxDistance = 90
    controls.target.set(0, 0, 0)

    const stars = new THREE.Points(
      new THREE.BufferGeometry(),
      new THREE.PointsMaterial({
        color: "#e2e8f0",
        size: 0.045,
        sizeAttenuation: true,
      })
    )
    const starPositions = new Float32Array(700 * 3)
    for (let i = 0; i < 700; i += 1) {
      const radius = 42 + Math.random() * 10
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      starPositions[i * 3 + 1] = radius * Math.cos(phi)
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    }
    stars.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(starPositions, 3)
    )
    scene.add(stars)

    const orbitPoints = seasons3dOrbitPoints(180).map(
      (point) => new THREE.Vector3(point.x, point.y, point.z)
    )
    const first = orbitPoints[0]
    if (first) orbitPoints.push(first.clone())
    const orbitLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(orbitPoints),
      new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.38,
      })
    )
    const orbitDressing = new THREE.Group()
    orbitDressing.add(orbitLine)
    scene.add(orbitDressing)

    for (const marker of SEASONS_3D_MARKERS) {
      const at = seasons3dEarthPosition(marker.day)
      const group = new THREE.Group()
      group.position.set(at.x, at.y, at.z)
      const color =
        marker.kind === "perihelion"
          ? 0xfb7185
          : marker.kind === "solstice"
            ? marker.day < 200
              ? 0xf97316
              : 0x38bdf8
            : 0xe2e8f0
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 16, 12),
        new THREE.MeshBasicMaterial({ color })
      )
      group.add(dot)
      const label = new CSS2DObject(
        labelElement(
          marker.label,
          marker.kind === "perihelion" ? "#fb7185" : "#f8fafc"
        )
      )
      label.position.y = marker.kind === "perihelion" ? -0.48 : 0.42
      group.add(label)
      orbitDressing.add(group)
    }

    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(SUN_RADIUS, 32, 24),
      new THREE.MeshBasicMaterial({ color: "#fbbf24" })
    )
    scene.add(sun)
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeSunGlow(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    sunGlow.scale.set(2.15, 2.15, 1)
    scene.add(sunGlow)
    const sunLabel = new CSS2DObject(labelElement("Sun", "#fde68a"))
    sunLabel.position.set(0, 1.05, 0)
    scene.add(sunLabel)

    const earthAnchor = new THREE.Group()
    scene.add(earthAnchor)
    const tiltGroup = new THREE.Group()
    earthAnchor.add(tiltGroup)
    const spinGroup = new THREE.Group()
    tiltGroup.add(spinGroup)

    const landMap = makeEarthTexture()
    const earthMaterial = new THREE.ShaderMaterial({
      uniforms: {
        landMap: { value: landMap },
        sunDirection: { value: new THREE.Vector3(1, 0, 0) },
        showHeat: { value: 1 },
      },
      vertexShader: EARTH_VERTEX,
      fragmentShader: EARTH_FRAGMENT,
    })
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(SEASONS_3D_EARTH_RADIUS, 64, 40),
      earthMaterial
    )
    spinGroup.add(earth)

    const upright = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.95, 0),
        new THREE.Vector3(0, 0.95, 0),
      ]),
      new THREE.LineDashedMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.4,
        dashSize: 0.07,
        gapSize: 0.05,
      })
    )
    upright.computeLineDistances()
    earthAnchor.add(upright)

    const axis = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -0.78, 0),
        new THREE.Vector3(0, 0.78, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    )
    tiltGroup.add(axis)
    const northCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 10),
      new THREE.MeshBasicMaterial({ color: "#fbbf24" })
    )
    northCap.position.y = 0.78
    const southCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 10),
      new THREE.MeshBasicMaterial({ color: "#38bdf8" })
    )
    southCap.position.y = -0.78
    tiltGroup.add(northCap, southCap)
    const northLabel = new CSS2DObject(labelElement("North", "#fbbf24"))
    northLabel.position.set(0, 0.98, 0)
    const southLabel = new CSS2DObject(labelElement("South", "#7dd3fc"))
    southLabel.position.set(0, -0.98, 0)
    tiltGroup.add(northLabel, southLabel)

    const ringRoot = new THREE.Group()
    const dayArcRoot = new THREE.Group()
    tiltGroup.add(ringRoot, dayArcRoot)

    const subsolar = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 14, 12),
      new THREE.MeshBasicMaterial({ color: "#f97316" })
    )
    tiltGroup.add(subsolar)

    const rays = RAY_LATITUDES.map(() => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 1, 8),
        new THREE.MeshBasicMaterial({ color: "#fbbf24" })
      )
      scene.add(mesh)
      return mesh
    })

    host.append(renderer.domElement, labelRenderer.domElement)

    const resize = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (width < 2 || height < 2) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
      labelRenderer.setSize(width, height)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(host)

    let follow = true
    let appliedView: Seasons3dView | null = null
    let appliedCameraRequest = -1
    let ringTilt = Number.NaN
    let arcKey = ""
    const onControlStart = () => {
      follow = false
    }
    controls.addEventListener("start", onControlStart)

    const desiredPosition = new THREE.Vector3()
    const desiredTarget = new THREE.Vector3()
    let frame = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const props = propsRef.current
      const earthPos = seasons3dEarthPosition(props.day)
      const pole = seasons3dNorthPole(props.tiltDeg)
      const sunDir = seasons3dSunDirection(props.day)
      const localSun = seasons3dLocalSun(props.day, props.tiltDeg)
      const subsolarLat = seasons3dSubsolarLatitudeDeg(props.day, props.tiltDeg)

      orbitDressing.visible = props.view === "orbit"
      earthAnchor.position.set(earthPos.x, earthPos.y, earthPos.z)
      tiltGroup.rotation.z = (-props.tiltDeg * Math.PI) / 180
      if (props.spinEarth && !reduced) spinGroup.rotation.y += dt * 0.45

      const sunUniform = earthMaterial.uniforms.sunDirection
      if (sunUniform) sunUniform.value.set(sunDir.x, sunDir.y, sunDir.z)
      const heatUniform = earthMaterial.uniforms.showHeat
      if (heatUniform) heatUniform.value = props.showHeat ? 1 : 0

      subsolar.position.set(
        localSun.x * SEASONS_3D_EARTH_RADIUS * 1.03,
        localSun.y * SEASONS_3D_EARTH_RADIUS * 1.03,
        localSun.z * SEASONS_3D_EARTH_RADIUS * 1.03
      )

      if (ringTilt !== props.tiltDeg) {
        ringTilt = props.tiltDeg
        clearGroup(ringRoot)
        addRing(ringRoot, 0, 0xffffff, 0.85)
        addRing(ringRoot, 45, 0xfbbf24, 0.45)
        addRing(ringRoot, -45, 0x38bdf8, 0.45)
        if (props.tiltDeg > 0.4 && props.tiltDeg < 89.6) {
          addRing(ringRoot, props.tiltDeg, 0xf97316, 0.7)
          addRing(ringRoot, -props.tiltDeg, 0xf97316, 0.7)
          addRing(ringRoot, 90 - props.tiltDeg, 0xbae6fd, 0.55)
          addRing(ringRoot, props.tiltDeg - 90, 0xbae6fd, 0.55)
        }
      }
      ringRoot.visible = props.showRings
      dayArcRoot.visible = props.showRings

      const nextArcKey = `${Math.round(props.day * 4)}:${props.tiltDeg.toFixed(2)}`
      if (arcKey !== nextArcKey) {
        arcKey = nextArcKey
        clearGroup(dayArcRoot)
        const noon = (Math.atan2(localSun.x, localSun.z) * 180) / Math.PI
        for (const latitude of [45, -45] as const) {
          const hours = daylightHoursFor(latitude, subsolarLat)
          if (hours < 0.2) continue
          const half = (hours / 24) * 180
          addRing(
            dayArcRoot,
            latitude,
            latitude > 0 ? 0xfbbf24 : 0x38bdf8,
            1,
            noon - half,
            noon + half
          )
        }
      }

      rays.forEach((mesh, index) => {
        const latitude = RAY_LATITUDES[index] ?? 0
        const hit = seasons3dNoonPoint(props.day, props.tiltDeg, latitude)
        const end = new THREE.Vector3(hit.x, hit.y, hit.z)
          .applyQuaternion(tiltGroup.quaternion)
          .add(earthAnchor.position)
        const start = end
          .clone()
          .normalize()
          .multiplyScalar(SUN_RADIUS + 0.04)
        aimCylinder(mesh, start, end)
        mesh.visible = props.showRays && mesh.visible
        const material = mesh.material
        if (material instanceof THREE.MeshBasicMaterial) {
          material.color.copy(rayColor(Math.abs(latitude - subsolarLat)))
        }
      })

      if (
        props.view !== appliedView ||
        props.cameraRequest !== appliedCameraRequest
      ) {
        follow = true
        appliedView = props.view
        appliedCameraRequest = props.cameraRequest
      }
      if (follow) {
        const pose = seasons3dCamera(props.view, earthPos, pole, camera.aspect)
        desiredPosition.set(pose.position.x, pose.position.y, pose.position.z)
        desiredTarget.set(pose.target.x, pose.target.y, pose.target.z)
        const blend = reduced ? 1 : 0.14
        camera.position.lerp(desiredPosition, blend)
        controls.target.lerp(desiredTarget, blend)
      }
      controls.update()
      renderer.render(scene, camera)
      labelRenderer.render(scene, camera)
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      controls.removeEventListener("start", onControlStart)
      controls.dispose()
      landMap.dispose()
      disposeObject(scene)
      renderer.dispose()
      renderer.domElement.remove()
      labelRenderer.domElement.remove()
    }
  }, [])

  const month = seasons3dMonthName(day)
  const detail = seasons3dDateDetail(day)
  const views: { id: Seasons3dView; label: string }[] = [
    { id: "orbit", label: "Orbit" },
    { id: "earth", label: "Earth" },
    { id: "pole", label: "North Pole" },
  ]

  return (
    <div className="relative h-full min-h-0 w-full">
      <div
        ref={frameRef}
        className="absolute inset-0 overflow-hidden rounded-xl bg-[#020617]"
      />
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-col gap-2 rounded-2xl border border-white/15 bg-[#0f172a]/90 px-3 py-2.5 text-white shadow-xl backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => onPlayingChange(!playing)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : "Play"}
            </Button>
            <p className="text-sm font-medium">
              {month}
              {detail ? (
                <span className="text-white/70"> · {detail}</span>
              ) : null}
            </p>
            <div className="ml-auto flex flex-wrap gap-1">
              {views.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={view === item.id ? "default" : "outline"}
                  className={
                    view === item.id
                      ? undefined
                      : "border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
                  }
                  aria-pressed={view === item.id}
                  onClick={() => onViewChange(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
          <Slider
            aria-label="Day of year"
            min={1}
            max={TILT_YEAR_DAYS}
            step={1}
            value={[Math.round(day)]}
            onValueChange={(value) => {
              const next = value[0]
              if (next == null) return
              onPlayingChange(false)
              onDayChange(next)
            }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/70">
            <div className="flex items-center gap-2">
              <span className="font-medium text-orange-400">Direct</span>
              <span
                aria-hidden
                className="h-2 w-16 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #f97316 0%, #fbbf24 45%, #38bdf8 100%)",
                }}
              />
              <span className="font-medium text-sky-400">Indirect</span>
            </div>
            <p>Sizes are not to scale. January is drawn extra close.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
