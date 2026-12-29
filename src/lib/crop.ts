/** Which square of a picture is used. */
export type Crop = {
  /** 1 shows as much as fits in the square; 2 shows half of that. */
  zoom: number
  /** The middle of the square, as a part of the picture's width and height (0 to 1). */
  x: number
  y: number
}

type Size = { width: number; height: number }

export const ZOOM_MAX = 3
export const MIDDLE: Crop = { zoom: 1, x: 0.5, y: 0.5 }

/** The sides an item's image is stored with at most (docs/product/gacha.md, G-D6). */
const STORED_SIDE = 800

/** The square in the picture's own pixels. It never sticks out: a middle too close to an edge counts as further in. */
export function squareOf({ width, height }: Size, { zoom, x, y }: Crop) {
  const side = Math.min(width, height) / zoom
  return {
    side,
    left: within(0, x * width - side / 2, width - side),
    top: within(0, y * height - side / 2, height - side),
  }
}

/** The crop after dragging the picture to the right and down, as a part of the square's side. */
export function dragged(size: Size, crop: Crop, right: number, down: number): Crop {
  const { side, left, top } = squareOf(size, crop)
  const moved = {
    zoom: crop.zoom,
    x: (left + side / 2 - right * side) / size.width,
    y: (top + side / 2 - down * side) / size.height,
  }
  // What was dragged past an edge is forgotten, so dragging back works at once.
  const kept = squareOf(size, moved)
  return {
    zoom: crop.zoom,
    x: (kept.left + side / 2) / size.width,
    y: (kept.top + side / 2) / size.height,
  }
}

/** The crop with another zoom, around the same middle. */
export function zoomed(crop: Crop, zoom: number): Crop {
  return { ...crop, zoom: within(1, zoom, ZOOM_MAX) }
}

/** Cuts the square out of the picture. */
export async function cutOut(file: File, crop: Crop): Promise<File> {
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file)
  } catch {
    // Not a picture this browser can read: the server says what is wrong with it.
    return file
  }
  const { side, left, top } = squareOf(picture, crop)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.max(1, Math.min(STORED_SIDE, Math.round(side)))
  const drawing = canvas.getContext('2d')!
  drawing.imageSmoothingQuality = 'high'
  drawing.drawImage(picture, left, top, side, side, 0, 0, canvas.width, canvas.height)
  picture.close()
  // PNG loses nothing: the server makes it a JPEG when that is smaller.
  const square = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  return square ? new File([square], 'picture.png', { type: 'image/png' }) : file
}

function within(least: number, value: number, most: number) {
  return Math.min(most, Math.max(least, value))
}
