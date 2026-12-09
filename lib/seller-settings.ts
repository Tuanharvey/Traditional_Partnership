import { z } from 'zod'

export const sellerSettingsSchema = z.object({
  businessName: z.string().trim().max(140).default(''),
  taxCode: z.string().trim().max(32).default(''),
  adminEmail: z.email().or(z.literal('')).default(''),
  notificationEmail: z.email().or(z.literal('')).default(''),
  country: z.string().trim().min(1).max(80).default('Việt Nam'),
  province: z.string().trim().max(100).default(''),
  address: z.string().trim().max(300).default(''),
  businessSector: z.enum(['handmade', 'ceramics', 'textiles', 'bamboo', 'other']).default('handmade'),
  businessType: z.enum(['household', 'company', 'individual']).default('household'),
  timezone: z.string().trim().max(64).default('Asia/Ho_Chi_Minh'),
  weightUnit: z.enum(['g', 'kg', 'lb']).default('g'),
  decimalPrecision: z.number().int().min(0).max(4).default(0),
  logoUrl: z.string().url().or(z.literal('')).default(''),
  invoiceFooter: z.string().trim().max(500).default(''),
  showInvoiceLogo: z.boolean().default(true),
  storefrontTheme: z.enum(['classic', 'compact']).default('classic'),
  storefrontHeadline: z.string().trim().max(120).default(''),
})

export type SellerSettings = z.infer<typeof sellerSettingsSchema>

export const defaultSellerSettings: SellerSettings = {
  businessName: '',
  taxCode: '',
  adminEmail: '',
  notificationEmail: '',
  country: 'Việt Nam',
  province: '',
  address: '',
  businessSector: 'handmade',
  businessType: 'household',
  timezone: 'Asia/Ho_Chi_Minh',
  weightUnit: 'g',
  decimalPrecision: 0,
  logoUrl: '',
  invoiceFooter: '',
  showInvoiceLogo: true,
  storefrontTheme: 'classic',
  storefrontHeadline: '',
}

export function getSellerSettings(value: unknown): SellerSettings {
  const parsed = sellerSettingsSchema.safeParse(value ?? {})
  return parsed.success ? { ...defaultSellerSettings, ...parsed.data } : defaultSellerSettings
}
