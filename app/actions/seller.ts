'use server'

import { randomUUID } from 'node:crypto'
import { del } from '@vercel/blob'
import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { sellerProfiles } from '@/lib/db/schema'
import { sellerSettingsSchema } from '@/lib/seller-settings'
import { requireUserId } from '@/lib/session'

const sellerProfileSchema = z.object({
  shopName: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(500).default(''),
  contactPhone: z.string().regex(/^(?:[0-9]{10})?$/, 'Số điện thoại phải có đúng 10 chữ số.').default(''),
})

export type SellerSettingsActionState = {
  status: 'idle' | 'success' | 'error'
  message: string
  savedAt?: number
}

function formString(formData: FormData, key: string) {
  const value = formData.get(key)
  return typeof value === 'string' ? value : ''
}

function isSellerLogoUrl(value: string, userId: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:'
      && url.hostname.endsWith('.blob.vercel-storage.com')
      && url.pathname.startsWith(`/seller-logos/${encodeURIComponent(userId)}/`)
  } catch {
    return false
  }
}

export async function saveSellerSettings(_previousState: SellerSettingsActionState, formData: FormData): Promise<SellerSettingsActionState> {
  const userId = await requireUserId()
  const profile = sellerProfileSchema.safeParse({
    shopName: formString(formData, 'shopName'),
    bio: formString(formData, 'bio'),
    contactPhone: formString(formData, 'contactPhone'),
  })
  const settings = sellerSettingsSchema.safeParse({
    businessName: formString(formData, 'businessName'),
    taxCode: formString(formData, 'taxCode'),
    adminEmail: formString(formData, 'adminEmail').trim(),
    notificationEmail: formString(formData, 'notificationEmail').trim(),
    country: formString(formData, 'country'),
    province: formString(formData, 'province'),
    address: formString(formData, 'address'),
    businessSector: formString(formData, 'businessSector'),
    businessType: formString(formData, 'businessType'),
    timezone: formString(formData, 'timezone'),
    weightUnit: formString(formData, 'weightUnit'),
    decimalPrecision: Number(formString(formData, 'decimalPrecision')),
    logoUrl: formString(formData, 'logoUrl'),
    invoiceFooter: formString(formData, 'invoiceFooter'),
    showInvoiceLogo: formData.get('showInvoiceLogo') === 'on',
    storefrontTheme: formString(formData, 'storefrontTheme'),
    storefrontHeadline: formString(formData, 'storefrontHeadline'),
  })

  if (!profile.success || !settings.success) {
    const phoneInvalid = !profile.success && profile.error.issues.some((issue) => issue.path[0] === 'contactPhone')
    return { status: 'error', message: phoneInvalid ? 'Số điện thoại phải có đúng 10 chữ số.' : 'Vui lòng kiểm tra tên cửa hàng, email và các trường bắt buộc.' }
  }
  if (settings.data.logoUrl && !isSellerLogoUrl(settings.data.logoUrl, userId)) {
    return { status: 'error', message: 'Logo không hợp lệ. Hãy tải ảnh lên từ thiết bị của bạn.' }
  }

  const [existing] = await db.select({ settings: sellerProfiles.settings }).from(sellerProfiles).where(eq(sellerProfiles.userId, userId)).limit(1)
  if (!existing) return { status: 'error', message: 'Không tìm thấy hồ sơ cửa hàng để cập nhật.' }

  await db.update(sellerProfiles).set({
    ...profile.data,
    settings: settings.data,
    updatedAt: new Date(),
  }).where(eq(sellerProfiles.userId, userId))

  const oldLogoUrl = existing.settings?.logoUrl
  if (oldLogoUrl && oldLogoUrl !== settings.data.logoUrl && isSellerLogoUrl(oldLogoUrl, userId)) {
    await del(oldLogoUrl).catch(() => undefined)
  }

  revalidatePath('/seller/dashboard')
  revalidatePath('/')
  return { status: 'success', message: 'Cấu hình chung đã được lưu và cập nhật trên chứng từ của cửa hàng.', savedAt: Date.now() }
}

export async function saveSellerProfile(formData: FormData) {
  const userId = await requireUserId()
  const parsed = sellerProfileSchema.safeParse({
    shopName: formData.get('shopName'),
    bio: formData.get('bio') ?? '',
    contactPhone: formData.get('contactPhone') ?? '',
  })

  if (!parsed.success) redirect(parsed.error.issues.some((issue) => issue.path[0] === 'contactPhone') ? '/seller/onboarding?issue=phone' : '/seller/onboarding?issue=invalid')

  const [existing] = await db.select({ id: sellerProfiles.id }).from(sellerProfiles).where(eq(sellerProfiles.userId, userId)).limit(1)

  if (existing) {
    await db.update(sellerProfiles).set({ ...parsed.data, updatedAt: new Date() }).where(and(eq(sellerProfiles.id, existing.id), eq(sellerProfiles.userId, userId)))
  } else {
    await db.insert(sellerProfiles).values({ id: randomUUID(), userId, ...parsed.data })
  }

  redirect('/seller/dashboard')
}
