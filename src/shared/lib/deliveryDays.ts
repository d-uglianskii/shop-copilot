import type { SourceKey } from '@/features/filters'

// Реалистичные сроки доставки в Астану для каждого маркетплейса
const DELIVERY_MAP: Record<SourceKey, number> = {
  // KZ — быстро
  kaspi:      1,
  flip:       1,
  technodom:  1,
  sulpak:     1,
  mechta:     1,
  arbuz:      1,
  small:      2,
  kz_market:  2,
  chocolife:  1,
  dns:        2,
  // Международные — дольше
  aliexpress: 14,
  temu:       10,
  shein:      12,
  amazon:     7,
}

export function getDeliveryDays(sourceKey: SourceKey): number {
  return DELIVERY_MAP[sourceKey]
}

export function formatDelivery(days: number | null): string {
  if (days === null) return 'Уточняйте сроки'
  if (days === 1)  return 'В Астану доставим за 1 день'
  if (days <= 3)   return `В Астану доставим за ${days} дня`
  if (days <= 6)   return `В Астану доставим за ${days} дней`
  if (days <= 13)  return `Доставка ~${days} дней`
  return `Доставка ${days}+ дней`
}

export function deliveryEmoji(days: number | null): string {
  if (days === null) return '📍'
  if (days === 1)    return '⚡'
  if (days <= 3)     return '📍'
  return '🚚'
}
