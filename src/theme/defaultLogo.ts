/**
 * The logo of an arcade that has not uploaded one: an alien of 11 by 10 square pixels, in the arcade's main colour.
 * Drawn for this project, one rectangle per run of pixels. `public/favicon.svg` is the same drawing in the default
 * colour, for the moment before the app has started.
 */
export const DEFAULT_LOGO_PATH =
  'M2 0h1v1h-1zM8 0h1v1h-1zM1 1h2v1h-2zM8 1h2v1h-2zM1 2h9v1h-9zM0 3h11v1h-11zM0 4h1v1h-1zM3 4h5v1h-5zM10 4h1v1h-1zM0 5h1v1h-1zM3 5h5v1h-5zM10 5h1v1h-1zM0 6h11v1h-11zM0 7h2v1h-2zM9 7h2v1h-2zM1 8h9v1h-9zM1 9h2v1h-2zM8 9h2v1h-2z'

/** The same as a tab icon: an image can't follow the page's colours, so the colour is written into it. */
export function defaultFavicon(color: string): string {
  // 12 by 12, with the alien in the middle: a tab icon is square.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.5 -1 12 12"><path fill="${color}" d="${DEFAULT_LOGO_PATH}"/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
