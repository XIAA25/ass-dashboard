import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { Dinner, DinnerSettings, Restaurant, RestaurantFields } from './types'

export const dinnerKeys = {
  current: ['dinner'] as const,
  restaurants: ['restaurants'] as const,
  settings: ['settings', 'dinner'] as const,
}

/** The newest poll. Slower than the board: a vote or an order can take a few seconds to show. */
export function useDinner() {
  return useQuery<Dinner>({
    queryKey: dinnerKeys.current,
    queryFn: () => apiJson<Dinner>('/dinner'),
    refetchInterval: 5000,
    staleTime: 0,
  })
}

/** One to three restaurants, favourite first. */
export function vote(restaurantIds: number[]): Promise<void> {
  return apiVoid('/dinner/vote', { method: 'PUT', json: { restaurantIds } })
}

export function order(restaurantId: number, text: string): Promise<void> {
  return apiVoid('/dinner/order', { method: 'PUT', json: { restaurantId, text } })
}

export function wantNoFood(): Promise<void> {
  return apiVoid('/dinner/opt-out', { method: 'PUT' })
}

export type DinnerPollAction = 'start' | 'close-voting' | 'close-ordering'

export function dinnerPollAction(action: DinnerPollAction): Promise<void> {
  return apiVoid(`/admin/dinner/${action}`, { method: 'POST' })
}

export function setDinnerHidden(hidden: boolean): Promise<void> {
  return apiVoid('/admin/dinner/visibility', { method: 'PUT', json: { hidden } })
}

/** Every restaurant, on or off, sorted by name. Admin only. */
export function useRestaurants() {
  return useQuery<Restaurant[]>({
    queryKey: dinnerKeys.restaurants,
    queryFn: () => apiJson<Restaurant[]>('/admin/restaurants'),
  })
}

/** A new restaurant starts on. */
export function createRestaurant(fields: RestaurantFields): Promise<Restaurant> {
  return apiJson<Restaurant>('/admin/restaurants', { method: 'POST', json: fields })
}

/** Replaces every field, on/off included. */
export function updateRestaurant({ id, ...fields }: Restaurant): Promise<Restaurant> {
  return apiJson<Restaurant>(`/admin/restaurants/${id}`, { method: 'PUT', json: fields })
}

/** Admin only. */
export function useDinnerSettings() {
  return useQuery<DinnerSettings>({
    queryKey: dinnerKeys.settings,
    queryFn: () => apiJson<DinnerSettings>('/admin/settings/dinner'),
  })
}

export function updateDinnerSettings(settings: DinnerSettings): Promise<DinnerSettings> {
  return apiJson<DinnerSettings>('/admin/settings/dinner', { method: 'PUT', json: settings })
}
