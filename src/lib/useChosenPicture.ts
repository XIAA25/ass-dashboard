import { useState } from 'react'
import { MIDDLE, type Crop } from './crop'

export type ChosenPicture = { file: File; crop: Crop }

/** A picture chosen for an item, and which square of it. Another picture starts in its middle again. */
export function useChosenPicture() {
  const [chosen, setChosen] = useState<ChosenPicture | null>(null)
  return {
    chosen,
    choose: (file: File) => setChosen({ file, crop: MIDDLE }),
    /** Takes the change, not the result: two moves can come before the screen is drawn again. */
    adjust: (change: (crop: Crop) => Crop) =>
      setChosen((current) => current && { ...current, crop: change(current.crop) }),
  }
}
