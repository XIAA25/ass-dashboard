import { useMemo } from 'react'
import { encode } from 'uqr'

/**
 * A QR code of `text`, as wide as its container. Always in the light theme, in both: many phones can't read a light code
 * on a dark background. The empty border of four squares around it belongs to a QR code: without it, phones don't find it.
 */
export function QrCode({ text, label }: { text: string; label: string }) {
  const { size, data } = useMemo(() => encode(text, { ecc: 'M', border: 4 }), [text])
  const squares = data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <div data-theme="light" className="w-full overflow-hidden rounded-2xl bg-surface text-fg">
      <svg
        role="img"
        aria-label={label}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="block w-full"
      >
        <path d={squares} fill="currentColor" />
      </svg>
    </div>
  )
}
