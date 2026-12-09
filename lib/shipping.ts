export const shippingMethodValues = ['standard', 'express', 'pickup'] as const

export const shippingMethods = [
  { value: 'standard', label: 'Giao hàng tiêu chuẩn' },
  { value: 'express', label: 'Giao hàng nhanh' },
  { value: 'pickup', label: 'Nhận tại cửa hàng' },
] as const

export type ShippingMethod = (typeof shippingMethodValues)[number]
export type OrderDeliveryInfo = {
  method?: ShippingMethod
  address?: string
  carrier?: string
  trackingNumber?: string
}

export const shippingMethodLabels: Record<ShippingMethod, string> = {
  standard: 'Giao hàng tiêu chuẩn',
  express: 'Giao hàng nhanh',
  pickup: 'Nhận tại cửa hàng',
}
