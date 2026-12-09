import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { financialEntries, orderRequestItems, orderRequests, productInventoryMovements, productWarehouseStock, products, warehouses } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const statusSchema = z.object({ status: z.enum(['accepted', 'completed', 'cancelled']) }).strict()
type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: RouteContext) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const parsed = statusSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Trạng thái đơn chưa hợp lệ.' }, { status: 400 })

  const [order] = await db.select().from(orderRequests).where(and(
    eq(orderRequests.id, id),
    eq(orderRequests.userId, session.user.id),
  )).limit(1)
  if (!order) return NextResponse.json({ error: 'Không tìm thấy yêu cầu đặt hàng.' }, { status: 404 })

  const allowed = order.status === 'new'
    ? ['accepted', 'cancelled']
    : order.status === 'accepted'
      ? ['completed', 'cancelled']
      : []
  if (!allowed.includes(parsed.data.status)) {
    return NextResponse.json({ error: 'Không thể chuyển đơn sang trạng thái này.' }, { status: 409 })
  }

  let stockConflict = false
  const updated = await db.transaction(async (transaction) => {
    const [changedOrder] = await transaction.update(orderRequests)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(and(
        eq(orderRequests.id, id),
        eq(orderRequests.userId, session.user.id),
        eq(orderRequests.status, order.status),
      ))
      .returning({ id: orderRequests.id })

    if (!changedOrder) return false

    if (parsed.data.status === 'accepted') {
      const items = await transaction.select().from(orderRequestItems).where(and(
        eq(orderRequestItems.orderRequestId, id), eq(orderRequestItems.userId, session.user.id),
      ))
      for (const item of items) {
        const stockRows = await transaction.select({
          id: productWarehouseStock.id,
          warehouseId: productWarehouseStock.warehouseId,
          quantity: productWarehouseStock.quantity,
        }).from(productWarehouseStock).innerJoin(warehouses, and(
          eq(productWarehouseStock.warehouseId, warehouses.id),
          eq(productWarehouseStock.userId, warehouses.userId),
        )).where(and(
          eq(productWarehouseStock.userId, session.user.id),
          eq(productWarehouseStock.productId, item.productId),
        )).orderBy(desc(warehouses.isDefault), warehouses.name)

        let remaining = item.quantity
        const allocations: { id: string; warehouseId: string; quantity: number }[] = []
        for (const stock of stockRows) {
          if (remaining <= 0) break
          const allocated = Math.min(stock.quantity, remaining)
          if (allocated > 0) {
            allocations.push({ ...stock, quantity: allocated })
            remaining -= allocated
          }
        }
        if (remaining > 0) {
          stockConflict = true
          throw new Error('INSUFFICIENT_STOCK')
        }

        for (const allocation of allocations) {
          const [changedStock] = await transaction.update(productWarehouseStock).set({
            quantity: sql`${productWarehouseStock.quantity} - ${allocation.quantity}`,
            updatedAt: new Date(),
          }).where(and(eq(productWarehouseStock.id, allocation.id), gte(productWarehouseStock.quantity, allocation.quantity)))
            .returning({ id: productWarehouseStock.id })
          if (!changedStock) {
            stockConflict = true
            throw new Error('INSUFFICIENT_STOCK')
          }
          await transaction.insert(productInventoryMovements).values({
            id: crypto.randomUUID(), userId: session.user.id, productId: item.productId,
            warehouseId: allocation.warehouseId, movementType: 'stock_out', quantity: allocation.quantity,
            referenceCode: id, note: `Xuất kho cho đơn hàng ${id.slice(0, 8)}`,
          })
        }

        const [changedProduct] = await transaction.update(products).set({
          stockQuantity: sql`${products.stockQuantity} - ${item.quantity}`,
          updatedAt: new Date(),
        }).where(and(
          eq(products.id, item.productId), eq(products.userId, session.user.id),
          gte(products.stockQuantity, item.quantity),
        )).returning({ id: products.id })
        if (!changedProduct) {
          stockConflict = true
          throw new Error('INSUFFICIENT_STOCK')
        }
      }
    }

    if (parsed.data.status === 'cancelled' && order.status === 'accepted') {
      const previousMovements = await transaction.select().from(productInventoryMovements).where(and(
        eq(productInventoryMovements.userId, session.user.id),
        eq(productInventoryMovements.referenceCode, id),
        eq(productInventoryMovements.movementType, 'stock_out'),
      ))
      for (const movement of previousMovements) {
        await transaction.insert(productWarehouseStock).values({
          id: crypto.randomUUID(), userId: session.user.id, productId: movement.productId,
          warehouseId: movement.warehouseId, quantity: movement.quantity, updatedAt: new Date(),
        }).onConflictDoUpdate({
          target: [productWarehouseStock.userId, productWarehouseStock.productId, productWarehouseStock.warehouseId],
          set: { quantity: sql`${productWarehouseStock.quantity} + ${movement.quantity}`, updatedAt: new Date() },
        })
        await transaction.update(products).set({
          stockQuantity: sql`${products.stockQuantity} + ${movement.quantity}`,
          updatedAt: new Date(),
        }).where(and(eq(products.id, movement.productId), eq(products.userId, session.user.id)))
        await transaction.insert(productInventoryMovements).values({
          id: crypto.randomUUID(), userId: session.user.id, productId: movement.productId,
          warehouseId: movement.warehouseId, movementType: 'stock_in', quantity: movement.quantity,
          referenceCode: id, note: `Hoàn kho do hủy đơn ${id.slice(0, 8)}`,
        })
      }
    }

    if (parsed.data.status === 'completed') {
      await transaction.insert(financialEntries).values({
        id: crypto.randomUUID(),
        userId: session.user.id,
        entryType: 'income',
        category: 'sales',
        description: `Đơn hàng ${id.slice(0, 8)}`,
        amount: Number(order.totalAmount).toFixed(2),
        paymentMethod: 'other',
        sourceOrderId: id,
      }).onConflictDoNothing({ target: financialEntries.sourceOrderId })
    }

    return true
  }).catch((error) => {
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') return false
    throw error
  })

  if (stockConflict) return NextResponse.json({ error: 'Tồn kho hiện tại không đủ để xác nhận đơn hàng.' }, { status: 409 })
  if (!updated) return NextResponse.json({ error: 'Đơn hàng vừa được cập nhật. Tải lại trang rồi thử lại.' }, { status: 409 })
  return NextResponse.json({ success: true })
}
