import { useEffect, useRef, useState, type RefObject } from 'react'

/** How wide an element is now, and again whenever that changes. */
export function useLineRoom<Element extends HTMLElement>(): [RefObject<Element | null>, number] {
  const ref = useRef<Element>(null)
  const [room, setRoom] = useState(0)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(() => setRoom(element.clientWidth))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, room]
}

const context = document.createElement('canvas').getContext('2d')

/** How wide a text is, without putting it on the page first: 14 px, or 12 px and always 500 inside a label. */
export function textWidth(text: string, weight: 400 | 500 = 400, size: 12 | 14 = 14): number {
  if (!context) return text.length * 8
  // Set every time: the font may have finished loading since.
  context.font = `${weight} ${size}px 'Geist', system-ui, sans-serif`
  // The line has figures of equal width (.timer), which a canvas can't measure: a 0 is as wide as each of them.
  return context.measureText(text.replace(/\d/g, '0')).width
}
