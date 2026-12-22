import type { DinnerOption, DinnerParticipant } from '../api/types'

/** A deadline as people say it, in their device's time zone: "19:30". */
export function clockTime(instant: string): string {
  return new Date(instant).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const RANKS = ['1st', '2nd', '3rd'] as const

export function restaurantName(options: DinnerOption[], id: number): string {
  return options.find((option) => option.restaurantId === id)?.name ?? ''
}

/** Whoever voted or ordered, and did not say they want no food. */
export function wantsFood({ choiceIds, optedOut, orderRestaurantId }: DinnerParticipant): boolean {
  return !optedOut && (choiceIds.length > 0 || orderRestaurantId !== null)
}
