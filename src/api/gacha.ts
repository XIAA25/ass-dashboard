import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { AdminItem, Rarity, RarityFields } from './types'

export const gachaKeys = {
  rarities: ['gacha', 'rarities'] as const,
  /** Every rarity's items: editing one can move it to another rarity. */
  allItems: ['gacha', 'items'] as const,
  items: (rarityId: number) => ['gacha', 'items', rarityId] as const,
}

/** From the most common to the rarest, with how many items each has. Admin only. */
export function useRarities() {
  return useQuery<Rarity[]>({
    queryKey: gachaKeys.rarities,
    queryFn: () => apiJson<Rarity[]>('/admin/gacha/rarities'),
  })
}

/** Replaces all of them at once, in this order; one that is left out is removed. */
export function updateRarities(rarities: RarityFields[]): Promise<Rarity[]> {
  return apiJson<Rarity[]>('/admin/gacha/rarities', { method: 'PUT', json: { rarities } })
}

/** Every item of one rarity, sorted by name. Admin only. */
export function useAdminItems(rarityId: number) {
  return useQuery<AdminItem[]>({
    queryKey: gachaKeys.items(rarityId),
    queryFn: () => apiJson<AdminItem[]>(`/admin/gacha/rarities/${rarityId}/items`),
  })
}

export interface ItemFields {
  name: string
  description: string
  rarityId: number
  /** Null keeps the image an existing item has. */
  image: File | null
}

/** @param id null for a new item, which needs an image */
export function saveItem(id: number | null, fields: ItemFields): Promise<AdminItem> {
  const formData = new FormData()
  formData.append('name', fields.name)
  formData.append('description', fields.description)
  formData.append('rarityId', String(fields.rarityId))
  if (fields.image) formData.append('image', fields.image)
  return id === null
    ? apiJson<AdminItem>('/admin/gacha/items', { method: 'POST', formData })
    : apiJson<AdminItem>(`/admin/gacha/items/${id}`, { method: 'PUT', formData })
}

export function deleteItem(id: number): Promise<void> {
  return apiVoid(`/admin/gacha/items/${id}`, { method: 'DELETE' })
}
