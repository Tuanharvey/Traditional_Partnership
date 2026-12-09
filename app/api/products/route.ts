import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { productInventoryMovements, productWarehouseStock, products, warehouses } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(''),
  category: z.enum(['ceramics', 'textiles', 'bamboo', 'lacquer', 'other']),
  price: z.number().positive().max(100_000_000),
  compareAtPrice: z.number().positive().max(100_000_000).nullable().default(null),
  materialCost: z.number().nonnegative().max(100_000_000),
  laborCost: z.number().nonnegative().max(100_000_000),
  sku: z.union([z.literal(''), z.string().trim().toUpperCase().min(2).max(80).regex(/^[A-Z0-9._-]+$/)]).default(''),
  barcode: z.string().trim().max(80).default(''),
  unit: z.string().trim().min(1).max(24).default('cái'),
  taxRate: z.number().min(0).max(100).default(0),
  taxIncluded: z.boolean().default(true),
  stockQuantity: z.number().int().min(0).max(10_000),
  imageUrls: z.array(z.string().trim().min(1).max(2048)).max(6),
  status: z.enum(['draft', 'published']),
}).strict()

function isHostedProductImage(value: string, userId: string) {
  try {
    const url = new URL(value, 'https://tp.invalid')
    if (url.origin === 'https://tp.invalid') {
      const pathname = url.searchParams.get('pathname')
      return url.pathname === '/api/uploads'
        && pathname?.startsWith(`products/${userId}/`) === true
        && /^products\/[a-zA-Z0-9_-]+\/[a-f0-9-]+\.(jpg|png|webp|gif|avif|bmp)$/i.test(pathname)
    }
    return url.protocol === 'https:'
      && url.hostname.endsWith('.blob.vercel-storage.com')
      && url.pathname.startsWith(`/products/${userId}/`)
  } catch {
    return false
  }
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = productSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Kiểm tra lại thông tin sản phẩm.' }, { status: 400 })

  if (parsed.data.imageUrls.some((url) => !isHostedProductImage(url, session.user.id))) {
    return NextResponse.json({ error: 'Ảnh cần được tải lên từ biểu mẫu sản phẩm.' }, { status: 400 })
  }
  if (parsed.data.status === 'published' && (!parsed.data.imageUrls.length || parsed.data.stockQuantity < 1)) {
    return NextResponse.json({ error: 'Sản phẩm cần có ít nhất một ảnh và còn hàng để đăng bán.' }, { status: 400 })
  }

  try {
    const userId = session.user.id
    const productId = randomUUID()
    await db.transaction(async (transaction) => {
      await transaction.insert(products).values({
        id: productId,
        userId,
        name: parsed.data.name,
        description: parsed.data.description,
        category: parsed.data.category,
        price: parsed.data.price.toFixed(2),
        compareAtPrice: parsed.data.compareAtPrice?.toFixed(2) ?? null,
        materialCost: parsed.data.materialCost.toFixed(2),
        laborCost: parsed.data.laborCost.toFixed(2),
        sku: parsed.data.sku.trim() || null,
        barcode: parsed.data.barcode.trim() || null,
        unit: parsed.data.unit,
        taxRate: parsed.data.taxRate.toFixed(2),
        taxIncluded: parsed.data.taxIncluded,
        stockQuantity: parsed.data.stockQuantity,
        imageUrls: parsed.data.imageUrls,
        status: parsed.data.status,
      })

      let [warehouse] = await transaction.select({ id: warehouses.id }).from(warehouses).where(and(
        eq(warehouses.userId, userId), eq(warehouses.isDefault, true),
      )).limit(1)
      if (!warehouse) {
        ;[warehouse] = await transaction.insert(warehouses).values({
          id: randomUUID(), userId, name: 'Kho chính', isDefault: true,
        }).returning({ id: warehouses.id })
      }

      await transaction.insert(productWarehouseStock).values({
        id: randomUUID(), userId, productId, warehouseId: warehouse.id, quantity: parsed.data.stockQuantity,
      })
      if (parsed.data.stockQuantity > 0) {
        await transaction.insert(productInventoryMovements).values({
          id: randomUUID(), userId, productId, warehouseId: warehouse.id,
          movementType: 'stock_in', quantity: parsed.data.stockQuantity,
          referenceCode: parsed.data.sku || productId.slice(0, 8).toUpperCase(), note: 'Tồn kho ban đầu',
        })
      }
    })

    return NextResponse.json({ id: productId }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '23505') {
      return NextResponse.json({ error: 'SKU này đã được dùng cho một sản phẩm khác trong cửa hàng.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Chưa thể lưu sản phẩm. Vui lòng thử lại.' }, { status: 500 })
  }
}
