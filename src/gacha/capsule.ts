import { STAGE_MS } from './pulls'

/**
 * Draws the capsule a pull comes out of (DESIGN.md, Pulling), at one moment in time. Nothing is remembered between two
 * drawings, so every moment can be drawn on its own. The capsule's centre is at 0, 0, and lengths are in pixels of a
 * scene in which the item's image is `IMAGE` wide: whoever calls it moves and scales the canvas.
 */
export interface CapsuleScene {
  /** Milliseconds since the capsule started to fall. */
  time: number
  /** How many stages play before it opens, 1 to 5. */
  stages: number
  /**
   * The colour of the rarity, as #rrggbb, or several for a rainbow. Only shown once it is open: until then, only the
   * wait may give it away.
   */
  colors: string[]
  /** The arcade's main colour, as #rrggbb: the lower half. */
  brand: string
  dark: boolean
  /** The edges of the screen, seen from the capsule's centre. */
  bounds: { left: number; top: number; width: number; height: number }
}

export const IMAGE = 260

/** The light of a rarity with the rainbow effect. Stronger than its label's colours, which can't be seen as light on white. */
export const RAINBOW = ['#ff5d73', '#ffb52e', '#4fd06a', '#2fc4ea', '#8b72ff', '#ff5fc4']

/** How long the opening keeps moving, in milliseconds. After that, every drawing is the same. */
export const OPENING_MS = 1900

const RADIUS = 82
/** The capsule rests a little below the centre of the image that will take its place. */
const REST_Y = 28
const FULL_TURN = Math.PI * 2

/** When each stage starts. */
const STARTS = STAGE_MS.map((_, index) => opensAfter(index))

/** How long it takes until the capsule opens. */
export function opensAfter(stages: number): number {
  return STAGE_MS.slice(0, stages).reduce((sum, duration) => sum + duration, 0)
}

export function drawCapsule(context: CanvasRenderingContext2D, scene: CapsuleScene): void {
  const opensAt = opensAfter(scene.stages)
  if (scene.time < opensAt) drawClosed(context, scene)
  else drawOpening(context, scene, scene.time - opensAt)
}

// Closed: what the capsule does

/** How the capsule stands at a moment: each stage adds something to it. */
function poseAt(time: number, stages: number) {
  const progress = (stage: number) =>
    stage <= stages ? between(time, STARTS[stage - 1], STARTS[stage - 1] + STAGE_MS[stage - 1]) : 0

  // Stage 1: it falls, bounces once, and is squashed for a moment when it lands.
  const fall = between(time, 0, 330)
  const bounce = between(time, 330, 560)
  const landed = time - 330
  const squash = landed > 0 ? 0.15 * Math.exp(-landed / 70) * Math.cos(landed / 38) : -0.05 * fall

  // Stage 2: it rocks twice, as if something inside wants out.
  const rocking = progress(2)
  const rock = Math.sin(rocking * FULL_TURN * 2) * (1 - 0.35 * rocking) * Math.min(1, rocking * 6) * 0.23

  // Stage 3: it leaves the ground, and light comes through the seam. Stage 4: more of it, and it trembles.
  const rising = progress(3)
  const trembling = progress(4)
  // Stage 5: more again, then the light goes out and everything holds still.
  const swelling = Math.min(1, progress(5) * 2)
  const silence = stages === 5 ? smooth(between(time, STARTS[4] + 900, STARTS[4] + 1350)) : 0
  const life = 1 - silence

  const shake = 1.6 * (trembling + swelling) * life
  const float = rising === 1 ? Math.sin((time - STARTS[3]) / 330) * 3 * life : 0
  return {
    x: rock * RADIUS + Math.sin(time * 0.09) * shake,
    y:
      REST_Y -
      120 * bounce * (1 - bounce) -
      34 * smooth(rising) -
      8 * trembling +
      float +
      Math.cos(time * 0.113) * shake * 0.6,
    /** How far of the way down it is, 0 to 1. */
    fallen: fall * fall,
    angle: -0.55 * (1 - fall) + 0.1 * Math.sin(bounce * Math.PI) + rock,
    squash,
    size: 1 + 0.05 * trembling + 0.06 * swelling - 0.2 * silence,
    /** Half the distance between the two halves. */
    gap: (3 * slowDown(rising) + 7 * trembling + 9 * swelling) * life,
    light: (0.55 * slowDown(rising) + 0.45 * trembling) * life,
    /** How much darker the room is. */
    dim: 0.5 * trembling + 0.35 * silence,
    dust: Math.round(12 * rising + 16 * trembling + 14 * swelling),
  }
}

function drawClosed(context: CanvasRenderingContext2D, scene: CapsuleScene): void {
  const { time, stages, brand, dark, bounds } = scene
  const pose = poseAt(time, stages)
  const above = bounds.top - RADIUS
  const y = above + (pose.y - above) * pose.fallen
  fillRoom(context, scene, pose.dim)

  // Its shadow, the smaller the higher it is.
  const near = clamp(1 - (REST_Y - y) / 330)
  drawGlow(context, '#000000', (dark ? 0.75 : 0.26) * near, {
    x: pose.x,
    y: REST_Y + RADIUS + 8,
    radius: RADIUS * (0.6 + 0.55 * near),
    flatness: 0.13,
  })

  if (pose.light > 0) {
    // On white, white light can't be seen: there it is amber.
    const warm = dark ? '#ffe9b8' : '#f2b347'
    drawGlow(context, warm, (dark ? 0.34 : 0.55) * pose.light, {
      x: pose.x,
      y,
      radius: 120 + 130 * pose.light,
    })
    drawGlow(context, warm, pose.light, {
      x: pose.x,
      y,
      radius: 110 + 76 * pose.light,
      flatness: 0.06 + 0.004 * pose.gap,
    })
    drawDust(context, scene, pose.dust, pose.light, pose.x, y)
  }

  context.save()
  context.translate(pose.x, y + RADIUS * Math.max(0, pose.squash))
  context.rotate(pose.angle)
  context.scale(pose.size * (1 + pose.squash), pose.size * (1 - pose.squash))
  drawContent(context, dark, pose.angle, pose.gap)
  drawLowerHalf(context, brand, pose.gap)
  if (pose.light > 0) {
    context.fillStyle = withAlpha('#fffaec', pose.light)
    fillRounded(context, -RADIUS, -pose.gap, RADIUS * 2, pose.gap * 2, pose.gap)
  }
  drawUpperHalf(context, dark, -pose.gap, pose.light)
  context.restore()
}

/** What is inside is only a dark shape: it says nothing about the item. */
function drawContent(context: CanvasRenderingContext2D, dark: boolean, angle: number, gap: number): void {
  context.save()
  context.beginPath()
  context.arc(0, 0, RADIUS - 4, 0, FULL_TURN)
  context.clip()
  context.translate(0, -14 - gap / 2)
  // It leans a little against the way the capsule leans.
  context.rotate(0.32 - 0.7 * angle)
  context.fillStyle = dark ? '#08080c9e' : '#28263c4d'
  fillRounded(context, -34, -34, 68, 68, 9)
  context.restore()
}

/** Dust drawn towards the light. */
function drawDust(
  context: CanvasRenderingContext2D,
  { time, dark }: CapsuleScene,
  count: number,
  light: number,
  x: number,
  y: number,
): void {
  for (let index = 0; index < count; index++) {
    const way = (time / (1100 + 700 * scatter(index, 1)) + scatter(index, 0)) % 1
    const direction = scatter(index, 2) * FULL_TURN
    const far = 120 + 90 * scatter(index, 3)
    const distance = far + (64 - far) * way * way
    context.fillStyle = withAlpha(dark ? '#fff1d0' : '#d68c1e', Math.sin(way * Math.PI) * 0.8 * light)
    fillCircle(
      context,
      x + Math.cos(direction) * distance,
      y + Math.sin(direction) * distance * 0.9,
      0.9 + 1.3 * scatter(index, 4),
    )
  }
}

// Open: the light takes the colour of the rarity

/** From nearly nothing for one stage to everything for five. */
const POWER = [0.16, 0.4, 0.6, 0.8, 1]
const SPARKS = [0, 16, 30, 48, 80]

function drawOpening(context: CanvasRenderingContext2D, scene: CapsuleScene, time: number): void {
  const { stages, colors, brand, dark } = scene
  const power = POWER[stages - 1]
  const pose = poseAt(opensAfter(stages) - 1, stages)
  fillRoom(context, scene, pose.dim * (1 - between(time, 0, 260)))

  // A flash, then a glow that stays behind the item.
  drawColoredGlow(
    context,
    stages > 3 && dark ? ['#ffffff'] : colors,
    0.9 * power * (1 - between(time, 0, 240)),
    620,
  )
  const settling = slowDown(between(time, 0, 1100))
  const glow = power * (0.75 - 0.45 * settling) * between(time, 0, 60)
  drawColoredGlow(context, colors, glow, 180 + 240 * settling)

  for (let ring = 0; ring < stages - 2; ring++) {
    const way = between(time, ring * 110, 750 + ring * 110)
    if (way === 0 || way === 1) continue
    context.strokeStyle = withAlpha(
      ring % 2 === 1 && dark ? '#ffffff' : colors[ring % colors.length],
      0.75 * (1 - way),
    )
    context.lineWidth = 0.4 + 2.5 * (1 - way)
    context.beginPath()
    context.arc(0, 0, 70 + 330 * slowDown(way), 0, FULL_TURN)
    context.stroke()
  }

  // The halves fly apart, and are gone before the name appears under the image.
  const apart = slowDown(between(time, 0, 620))
  const visible = 1 - between(time, 170, 400)
  if (visible > 0) {
    context.globalAlpha = visible
    context.save()
    context.translate(70 * apart, pose.y - 190 * apart)
    context.rotate(0.9 * apart)
    context.scale(pose.size, pose.size)
    drawUpperHalf(context, dark, -pose.gap, 0)
    context.restore()
    context.save()
    context.translate(-50 * apart, pose.y + 120 * apart * apart)
    context.rotate(-0.55 * apart)
    context.scale(pose.size, pose.size)
    drawLowerHalf(context, brand, pose.gap)
    context.restore()
    context.globalAlpha = 1
  }

  drawSparks(context, scene, time)

  // The edge of light around the image, which covers the rest of it. A rainbow already has one of its own.
  const edge = stages > 1 && colors.length === 1 ? between(time, 420, 900) : 0
  if (edge > 0) {
    context.save()
    context.globalAlpha = edge
    context.shadowColor = withAlpha(colors[0], 0.75)
    context.shadowBlur = 24 * (stages - 1)
    context.fillStyle = colors[0]
    fillRounded(context, -IMAGE / 2 + 1, -IMAGE / 2 + 1, IMAGE - 2, IMAGE - 2, 12)
    context.restore()
  }
}

function drawSparks(context: CanvasRenderingContext2D, scene: CapsuleScene, time: number): void {
  const { stages, colors, dark } = scene
  for (let index = 0; index < SPARKS[stages - 1]; index++) {
    const way = time / (700 + 225 * stages * scatter(index, 5))
    if (way >= 1) continue
    const direction = scatter(index, 6) * FULL_TURN
    const distance = 60 + (150 + 190 * scatter(index, 7)) * (0.7 + 0.1 * stages) * slowDown(way)
    const size = 2 + 3 * scatter(index, 9)
    context.save()
    // They fly out, and start to fall.
    context.translate(Math.cos(direction) * distance, Math.sin(direction) * distance + 130 * way * way)
    context.rotate(direction + way * 5 * (scatter(index, 8) - 0.5))
    context.fillStyle = withAlpha(
      index % 4 === 0 && dark ? '#ffffff' : colors[index % colors.length],
      1 - way ** 3,
    )
    if (index % 3 === 0) fillRounded(context, -1.3 * size, -size / 3, 2.6 * size, size / 1.5, size / 3)
    else fillCircle(context, 0, 0, size / 2)
    context.restore()
  }
}

// The two halves

function drawUpperHalf(context: CanvasRenderingContext2D, dark: boolean, y: number, light: number): void {
  context.save()
  context.translate(0, y)
  context.beginPath()
  context.arc(0, 0, RADIUS, Math.PI, FULL_TURN)
  context.closePath()
  context.fillStyle = dark ? '#ececf421' : '#28283c12'
  context.fill()
  if (light > 0) {
    const glow = context.createRadialGradient(0, 0, 0, 0, 0, RADIUS)
    glow.addColorStop(0, withAlpha('#fff6dc', 0.85 * light))
    glow.addColorStop(1, withAlpha('#fff0cd', 0.1 * light))
    context.fillStyle = glow
    context.fill()
  }
  context.lineWidth = 1.5
  context.strokeStyle = dark ? '#ffffff61' : '#1e1e3238'
  context.beginPath()
  context.arc(0, 0, RADIUS - 0.75, Math.PI, FULL_TURN)
  context.stroke()
  // Two streaks where a lamp is reflected.
  context.lineWidth = 6
  context.lineCap = 'round'
  context.strokeStyle = dark ? '#ffffffb8' : '#fffffff2'
  for (const [from, to] of [
    [1.14, 1.36],
    [1.42, 1.425],
  ]) {
    context.beginPath()
    context.arc(0, 0, RADIUS - 16, from * Math.PI, to * Math.PI)
    context.stroke()
  }
  context.fillStyle = dark ? '#ffffff80' : '#28283c40'
  fillRounded(context, -RADIUS - 3, -6, RADIUS * 2 + 6, 6, 3)
  context.restore()
}

function drawLowerHalf(context: CanvasRenderingContext2D, brand: string, y: number): void {
  context.save()
  context.translate(0, y)
  context.beginPath()
  context.arc(0, 0, RADIUS, 0, Math.PI)
  context.closePath()
  context.fillStyle = brand
  context.fill()
  // Lit from the upper left.
  const shade = context.createLinearGradient(-RADIUS, 0, RADIUS * 0.7, RADIUS)
  shade.addColorStop(0, '#ffffff38')
  shade.addColorStop(0.5, '#ffffff00')
  shade.addColorStop(0.5, '#00000000')
  shade.addColorStop(1, '#00000052')
  context.fillStyle = shade
  context.fill()
  for (const fill of [brand, '#0000002e']) {
    context.fillStyle = fill
    fillRounded(context, -RADIUS - 3, 0, RADIUS * 2 + 6, 6, 3)
  }
  context.restore()
}

// Small helpers

function fillRoom(context: CanvasRenderingContext2D, { dark, bounds }: CapsuleScene, dim: number): void {
  if (dim <= 0) return
  // A white room stays white: darkened, it would only look grey.
  context.fillStyle = withAlpha(dark ? '#000000' : '#3c2d14', dark ? dim : 0.12 * dim)
  context.fillRect(bounds.left, bounds.top, bounds.width, bounds.height)
}

/** Light, or a shadow, that fades towards its edge. `flatness` presses it into an ellipse. */
function drawGlow(
  context: CanvasRenderingContext2D,
  color: string,
  strength: number,
  { x = 0, y = 0, radius, flatness = 1 }: { x?: number; y?: number; radius: number; flatness?: number },
): void {
  if (strength <= 0) return
  context.save()
  context.translate(x, y)
  context.scale(1, flatness)
  const glow = context.createRadialGradient(0, 0, 0, 0, 0, radius)
  glow.addColorStop(0, withAlpha(color, strength))
  glow.addColorStop(0.45, withAlpha(color, 0.38 * strength))
  glow.addColorStop(1, withAlpha(color, 0))
  context.fillStyle = glow
  fillCircle(context, 0, 0, radius)
  context.restore()
}

/** One colour in the middle, or several around it. */
function drawColoredGlow(
  context: CanvasRenderingContext2D,
  colors: string[],
  strength: number,
  radius: number,
): void {
  const away = colors.length === 1 ? 0 : 0.4 * radius
  colors.forEach((color, index) => {
    const direction = (index / colors.length) * FULL_TURN
    drawGlow(context, color, strength, {
      x: Math.cos(direction) * away,
      y: Math.sin(direction) * away,
      radius: radius - away / 2,
    })
  })
}

function fillCircle(context: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  context.beginPath()
  context.arc(x, y, radius, 0, FULL_TURN)
  context.fill()
}

function fillRounded(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  corner: number,
): void {
  context.beginPath()
  context.roundRect(x, y, width, height, corner)
  context.fill()
}

/** #rrggbb with an opacity from 0 to 1. */
function withAlpha(color: string, opacity: number): string {
  return (
    color +
    Math.round(clamp(opacity) * 255)
      .toString(16)
      .padStart(2, '0')
  )
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** How far `time` is on its way between two moments, 0 to 1. */
function between(time: number, from: number, to: number): number {
  return clamp((time - from) / (to - from))
}

/** Starts fast, ends slow. */
function slowDown(way: number): number {
  return 1 - (1 - way) ** 3
}

/** Starts and ends slow. */
function smooth(way: number): number {
  return way * way * (3 - 2 * way)
}

/** A number from 0 to 1 that looks random but is always the same for the same speck: `which` picks another one. */
function scatter(index: number, which: number): number {
  const value = Math.sin(index * 127.1 + which * 311.7) * 43758.5453
  return value - Math.floor(value)
}
