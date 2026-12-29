import { useQuery } from '@tanstack/react-query'
import { apiBlob, apiJson, apiVoid } from './client'
import type {
  AdminItem,
  GachaSettings,
  Gift,
  ItemNameCheck,
  OwnedItem,
  PictureSuggestion,
  PlayerCollection,
  PlayerGacha,
  PullOutcome,
  Rarity,
  RarityFields,
} from './types'

export const gachaKeys = {
  rarities: ['gacha', 'rarities'] as const,
  /** Every rarity's items: editing one can move it to another rarity. */
  allItems: ['gacha', 'items'] as const,
  items: (rarityId: number) => ['gacha', 'items', rarityId] as const,
  mine: ['gacha', 'mine'] as const,
  myItems: ['gacha', 'my-items'] as const,
  settings: ['gacha', 'settings'] as const,
  player: (userId: number) => ['gacha', 'player', userId] as const,
  unseenGifts: ['gacha', 'unseen-gifts'] as const,
  nameCheck: (name: string) => ['gacha', 'name-check', name] as const,
  allPictureSuggestions: ['gacha', 'picture-suggestions'] as const,
  pictureSuggestions: (name: string) => ['gacha', 'picture-suggestions', name] as const,
  suggestedPicture: (address: string) => ['gacha', 'suggested-picture', address] as const,
}

/** The player's balance, the price, and per rarity what they have. Fetched on every visit: a cycle may just have paid. */
export function useMyGacha(metaGameOptIn: boolean) {
  return useQuery<PlayerGacha>({
    queryKey: gachaKeys.mine,
    queryFn: () => apiJson<PlayerGacha>('/gacha'),
    enabled: metaGameOptIn,
    staleTime: 0,
  })
}

/** The player's collection, the latest first. */
export function useMyItems() {
  return useQuery<OwnedItem[]>({
    queryKey: gachaKeys.myItems,
    queryFn: () => apiJson<OwnedItem[]>('/gacha/items'),
  })
}

/** The items of a player on the leaderboard, as the logged-in player may see them. */
export function usePlayerCollection(userId: number) {
  return useQuery<PlayerCollection>({
    queryKey: gachaKeys.player(userId),
    queryFn: () => apiJson<PlayerCollection>(`/gacha/players/${userId}`),
    staleTime: 0,
  })
}

/** All of them or, when the player can't afford that, none. */
export function pull(count: number): Promise<PullOutcome> {
  return apiJson<PullOutcome>('/gacha/pulls', { method: 'POST', json: { count } })
}

/** Whether an item has this name already, in any rarity. Not asked for an empty one. */
export function useItemNameCheck(name: string) {
  return useQuery<ItemNameCheck>({
    queryKey: gachaKeys.nameCheck(name),
    queryFn: () => apiJson<ItemNameCheck>(`/gacha/items/name-check?name=${encodeURIComponent(name)}`),
    enabled: name !== '',
    staleTime: 0,
  })
}

/** Pictures from the web for an item with this name, the best match first. Not asked for an empty one. */
export function usePictureSuggestions(name: string) {
  return useQuery<PictureSuggestion[]>({
    queryKey: gachaKeys.pictureSuggestions(name),
    queryFn: ({ signal }) =>
      apiJson<PictureSuggestion[]>(`/gacha/picture-suggestions?name=${encodeURIComponent(name)}`, { signal }),
    enabled: name !== '',
    // A second search would swap the pictures while the player is choosing.
    staleTime: Infinity,
  })
}

/**
 * One of those, as a file that can be uploaded like the player's own. It fails when its site doesn't give it, which is
 * normal. Loaded here and not by an `<img>`, so one that is no longer shown stops loading: a browser has only a few
 * requests at a time.
 *
 * @param address the suggestion's `imageUrl`
 */
export function useSuggestedPicture(address: string) {
  return useQuery<File>({
    queryKey: gachaKeys.suggestedPicture(address),
    queryFn: async ({ signal }) => {
      const picture = await apiBlob(address.replace(/^\/api/, ''), { signal })
      return new File([picture], 'picture', { type: picture.type })
    },
    staleTime: Infinity,
  })
}

/** Uses one of the player's waiting creations of this rarity. */
export function saveCreation(fields: ItemFields): Promise<PlayerGacha> {
  return apiJson<PlayerGacha>('/gacha/items', { method: 'POST', formData: toFormData(fields) })
}

/** What an admin gave the logged-in player and they have not closed the notice of, newest first. */
export function useUnseenGifts(metaGameOptIn: boolean) {
  return useQuery<Gift[]>({
    queryKey: gachaKeys.unseenGifts,
    queryFn: () => apiJson<Gift[]>('/gacha/gifts/unseen'),
    enabled: metaGameOptIn,
    refetchInterval: 5000,
    staleTime: 0,
  })
}

/** Closes the notice on all the player's devices. One given after `lastGiftId` is still announced. */
export function markGiftsSeen(lastGiftId: number): Promise<void> {
  return apiVoid('/gacha/gifts/seen', { method: 'POST', json: { lastGiftId } })
}

export function useGachaSettings() {
  return useQuery<GachaSettings>({
    queryKey: gachaKeys.settings,
    queryFn: () => apiJson<GachaSettings>('/admin/settings/gacha'),
  })
}

export function updateGachaSettings(
  settings: Omit<GachaSettings, 'averageDuplicateReturn'>,
): Promise<GachaSettings> {
  return apiJson<GachaSettings>('/admin/settings/gacha', { method: 'PUT', json: settings })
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

function toFormData(fields: ItemFields): FormData {
  const formData = new FormData()
  formData.append('name', fields.name)
  formData.append('description', fields.description)
  formData.append('rarityId', String(fields.rarityId))
  if (fields.image) formData.append('image', fields.image)
  return formData
}

/** @param id null for a new item, which needs an image */
export function saveItem(id: number | null, fields: ItemFields): Promise<AdminItem> {
  const formData = toFormData(fields)
  return id === null
    ? apiJson<AdminItem>('/admin/gacha/items', { method: 'POST', formData })
    : apiJson<AdminItem>(`/admin/gacha/items/${id}`, { method: 'PUT', formData })
}

export function deleteItem(id: number): Promise<void> {
  return apiVoid(`/admin/gacha/items/${id}`, { method: 'DELETE' })
}
