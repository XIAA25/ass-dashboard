import { useEffect, useRef } from 'react'
import { drawCapsule, IMAGE, OPENING_MS, opensAfter, RAINBOW } from '../../gacha/capsule'
import type { RarityLook } from './Rarity'

/**
 * The capsule a pull comes out of (DESIGN.md, Pulling): it falls into its parent, a square, and opens there. How it
 * looks is in gacha/capsule.ts; this plays it, over the whole screen and behind everything else on it.
 */
export function PullCapsule({
  stage,
  stages,
  open,
  rarity: { color, effect },
}: {
  /** The stage that plays now. */
  stage: number
  /** How many there are before it opens. */
  stages: number
  open: boolean
  /** For the light when it opens. */
  rarity: RarityLook
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const startedAt = useRef<number>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const square = canvas?.parentElement
    const context = canvas?.getContext('2d')
    if (!canvas || !square || !context) return
    const opensAt = opensAfter(stages)
    const mountedAt = (startedAt.current ??= performance.now())
    // "Show it" opens it before its time.
    const since = open ? performance.now() - opensAt : mountedAt
    const brand = getComputedStyle(canvas).getPropertyValue('--brand-primary').trim()
    let frame = 0

    function draw() {
      if (!canvas || !square || !context) return
      const elapsed = performance.now() - since
      const time = open ? elapsed : Math.min(elapsed, opensAt - 1)
      const density = Math.min(window.devicePixelRatio, 2)
      const width = Math.round(canvas.clientWidth * density)
      const height = Math.round(canvas.clientHeight * density)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      const image = square.getBoundingClientRect()
      const scale = image.width / IMAGE
      const x = image.left + image.width / 2
      const y = image.top + image.height / 2
      context.setTransform(density, 0, 0, density, 0, 0)
      context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
      context.translate(x, y)
      context.scale(scale, scale)
      drawCapsule(context, {
        time,
        stages,
        colors: effect === 'RAINBOW' ? RAINBOW : [color],
        brand,
        dark: document.documentElement.dataset.theme === 'dark',
        bounds: {
          left: -x / scale,
          top: -y / scale,
          width: canvas.clientWidth / scale,
          height: canvas.clientHeight / scale,
        },
      })
      if (time < opensAt + OPENING_MS) frame = requestAnimationFrame(draw)
    }

    function redraw() {
      cancelAnimationFrame(frame)
      draw()
    }

    draw()
    window.addEventListener('resize', redraw)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', redraw)
    }
  }, [stages, open, color, effect])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Pulling…"
      aria-hidden={open}
      data-stage={open ? undefined : stage}
      className="pull-capsule pointer-events-none fixed inset-0 -z-10 size-full"
    />
  )
}
