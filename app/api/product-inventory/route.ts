import { randomUUID } from 'node:crypto'
import { and, eq, gte, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { productInventoryMovements, productWarehouseStock, products, warehouses } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const movementSchema = z.object({
  productId: z.string().trim().min(1).max(80),
  warehouseId: z.string().trim().min(1).max(80),
  destinationWarehouseId: z.string().trim().min(1).max(80).optional(),
  movementType: z.enum(['stock_in', 'stock_out', 'transfer']),
  quantity: z.number().int().min(1).max(100_000),
  referenceCode: z.string().trim().max(80).default(''),
  note: z.string().trim().max(240).default(''),
}).strict()

function csvCell(value: string | number) {
  const text = String(value)
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${safeText.replaceAll('"', '""')}"`
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const warehouseId = new URL(request.url).searchParams.get('warehouseId')
  if (!warehouseId) return NextResponse.json({ error: 'Hãy chọn kho để xuất dữ liệu.' }, { status: 400 })

  const rows = await db.select({
    sku: products.sku,
    barcode: products.barcode,
    name: products.name,
    unit: products.unit,
    quantity: productWarehouseStock.quantity,
  }).from(productWarehouseStock).innerJoin(products, and(
    eq(productWarehouseStock.productId, products.id),
    eq(productWarehouseStock.userId, products.userId),
  )).innerJoin(warehouses, and(
    eq(productWarehouseStock.warehouseId, warehouses.id),
    eq(productWarehouseStock.userId, warehouses.userId),
  )).where(and(
    eq(productWarehouseStock.userId, session.user.id),
    eq(productWarehouseStock.warehouseId, warehouseId),
  )).orderBy(products.name)

  const lines = [
    ['sku', 'barcode', 'name', 'unit', 'quantity'].map(csvCell).join(','),
    ...rows.map((row) => [row.sku ?? '', row.barcode ?? '', row.name, row.unit, row.quantity].map(csvCell).join(',')),
  ]
  const filenameId = warehouseId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) || 'warehouse'
  return new Response(`\uFEFF${lines.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="tp-inventory-${filenameId}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  })
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = movementSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Kiểm tra lại sản phẩm, kho và số lượng.' }, { status: 400 })
  const { productId, warehouseId, destinationWarehouseId, movementType, quantity, referenceCode, note } = parsed.data
  const userId = session.user.id
  if (movementType === 'transfer' && (!destinationWarehouseId || destinationWarehouseId === warehouseId)) {
    return NextResponse.json({ error: 'Hãy chọn một kho nhận khác với kho xuất.' }, { status: 400 })
  }

  try {
    await db.transaction(async (transaction) => {
      const [product] = await transaction.select({ id: products.id }).from(products).where(and(
        eq(products.id, productId), eq(products.userId, userId),
      )).limit(1)
      const [sourceWarehouse] = await transaction.select({ id: warehouses.id }).from(warehouses).where(and(
        eq(warehouses.id, warehouseId), eq(warehouses.userId, userId),
      )).limit(1)
      if (!product || !sourceWarehouse) throw new Error('NOT_FOUND')

      let destinationWarehouse: { id: string } | undefined
      if (movementType === 'transfer' && destinationWarehouseId) {
        ;[destinationWarehouse] = await transaction.select({ id: warehouses.id }).from(warehouses).where(and(
          eq(warehouses.id, destinationWarehouseId), eq(warehouses.userId, userId),
        )).limit(1)
        if (!destinationWarehouse) throw new Error('NOT_FOUND')
      }

      if (movementType === 'stock_out' || movementType === 'transfer') {
        const [sourceStock] = await transaction.select({ id: productWarehouseStock.id }).from(productWarehouseStock).where(and(
          eq(productWarehouseStock.userId, userId),
          eq(productWarehouseStock.productId, productId),
          eq(productWarehouseStock.warehouseId, warehouseId),
          gte(productWarehouseStock.quantity, quantity),
        )).limit(1)
        if (!sourceStock) throw new Error('INSUFFICIENT_STOCK')

        const [changedStock] = await transaction.update(productWarehouseStock).set({
          quantity: sql`${productWarehouseStock.quantity} - ${quantity}`,
          updatedAt: new Date(),
        }).where(and(
          eq(productWarehouseStock.id, sourceStock.id),
          gte(productWarehouseStock.quantity, quantity),
        )).returning({ id: productWarehouseStock.id })
        if (!changedStock) throw new Error('INSUFFICIENT_STOCK')
      }

      if (movementType === 'stock_in' || movementType === 'transfer') {
        const targetWarehouseId = movementType === 'transfer' ? destinationWarehouse!.id : warehouseId
        await transaction.insert(productWarehouseStock).values({
          id: randomUUID(), userId, productId, warehouseId: targetWarehouseId, quantity, updatedAt: new Date(),
        }).onConflictDoUpdate({
          target: [productWarehouseStock.userId, productWarehouseStock.productId, productWarehouseStock.warehouseId],
          set: { quantity: sql`${productWarehouseStock.quantity} + ${quantity}`, updatedAt: new Date() },
        })
      }

      if (movementType !== 'transfer') {
        const change = movementType === 'stock_in' ? quantity : -quantity
        const [updatedProduct] = await transaction.update(products).set({
          stockQuantity: sql`${products.stockQuantity} + ${change}`,
          updatedAt: new Date(),
        }).where(and(
          eq(products.id, productId),
          eq(products.userId, userId),
          gte(products.stockQuantity, movementType === 'stock_out' ? quantity : 0),
        )).returning({ id: products.id })
        if (!updatedProduct) throw new Error('INSUFFICIENT_STOCK')
      }

      await transaction.insert(productInventoryMovements).values({
        id: randomUUID(), userId, productId, warehouseId,
        destinationWarehouseId: movementType === 'transfer' ? destinationWarehouseId : null,
        movementType, quantity, referenceCode, note,
      })
    })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ error: 'Không tìm thấy sản phẩm hoặc kho thuộc cửa hàng này.' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') {
      return NextResponse.json({ error: 'Kho không đủ số lượng để thực hiện thao tác.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Chưa thể ghi nhận biến động kho.' }, { status: 500 })
  }
}
