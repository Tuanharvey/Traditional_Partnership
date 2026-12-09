import { and, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { customers, financialEntries, inventoryItems, inventoryMovements, orderRequestItems, orderRequests, productInventoryMovements, productWarehouseStock, products, sellerProfiles, warehouses } from '@/lib/db/schema'

export async function getPublicProducts() {
  const rows = await db
    .select({
      id: products.id,
      name: products.name,
      description: products.description,
      category: products.category,
      price: products.price,
      imageUrls: products.imageUrls,
      shopName: sellerProfiles.shopName,
      shopId: sellerProfiles.id,
    })
    .from(products)
    .innerJoin(sellerProfiles, eq(products.userId, sellerProfiles.userId))
    .where(eq(products.status, 'published'))
    .orderBy(desc(products.createdAt))
    .limit(60)

  return rows.map((product) => ({
    ...product,
    price: Number(product.price),
  }))
}

export async function getPublicStorefront(shopId: string) {
  const [seller] = await db.select({ id: sellerProfiles.id, userId: sellerProfiles.userId, shopName: sellerProfiles.shopName, bio: sellerProfiles.bio, settings: sellerProfiles.settings }).from(sellerProfiles).where(eq(sellerProfiles.id, shopId)).limit(1)
  if (!seller) return null

  const rows = await db.select({ id: products.id, name: products.name, description: products.description, category: products.category, price: products.price, imageUrls: products.imageUrls }).from(products).where(and(eq(products.userId, seller.userId), eq(products.status, 'published'))).orderBy(desc(products.createdAt)).limit(60)
  return {
    shopName: seller.shopName,
    bio: seller.bio,
    settings: seller.settings,
    products: rows.map((product) => ({ ...product, price: Number(product.price), shopName: seller.shopName, shopId: seller.id })),
  }
}

export async function getSellerDashboardData(userId: string) {
  const [seller] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.userId, userId))
    .limit(1)

  if (!seller) return null

  const now = new Date()
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - 6)
  const weekStartString = weekStart.toISOString().slice(0, 10)
  const monthStartString = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const nextMonthString = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString().slice(0, 10)

  const [sellerProducts, sellerOrders, sellerEntries, materials, movements, weeklyTotals, monthlyTotals, sellerWarehouses, sellerCustomers, customerTotals, productStocks, productMovements] = await Promise.all([
    db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.createdAt)).limit(100),
    db.select().from(orderRequests).where(eq(orderRequests.userId, userId)).orderBy(desc(orderRequests.createdAt)).limit(50),
    db.select().from(financialEntries).where(eq(financialEntries.userId, userId)).orderBy(desc(financialEntries.entryDate), desc(financialEntries.createdAt)).limit(1000),
    db.select().from(inventoryItems).where(eq(inventoryItems.userId, userId)).orderBy(inventoryItems.name).limit(200),
    db.select({
      id: inventoryMovements.id,
      itemName: inventoryItems.name,
      unit: inventoryItems.unit,
      movementType: inventoryMovements.movementType,
      quantity: inventoryMovements.quantity,
      unitCost: inventoryMovements.unitCost,
      note: inventoryMovements.note,
      occurredAt: inventoryMovements.occurredAt,
    }).from(inventoryMovements).innerJoin(inventoryItems, and(
      eq(inventoryMovements.itemId, inventoryItems.id),
      eq(inventoryMovements.userId, inventoryItems.userId),
    )).where(eq(inventoryMovements.userId, userId)).orderBy(desc(inventoryMovements.occurredAt)).limit(30),
    db.select({
      entryType: financialEntries.entryType,
      total: sql<string>`coalesce(sum(${financialEntries.amount}), 0)`,
    }).from(financialEntries).where(and(eq(financialEntries.userId, userId), gte(financialEntries.entryDate, weekStartString))).groupBy(financialEntries.entryType),
    db.select({
      entryType: financialEntries.entryType,
      total: sql<string>`coalesce(sum(${financialEntries.amount}), 0)`,
    }).from(financialEntries).where(and(
      eq(financialEntries.userId, userId),
      gte(financialEntries.entryDate, monthStartString),
      lt(financialEntries.entryDate, nextMonthString),
    )).groupBy(financialEntries.entryType),
    db.select().from(warehouses).where(eq(warehouses.userId, userId)).orderBy(desc(warehouses.isDefault), warehouses.name),
    db.select().from(customers).where(eq(customers.userId, userId)).orderBy(desc(customers.updatedAt)).limit(500),
    db.select({
      phone: orderRequests.buyerPhone,
      orderCount: sql<number>`count(*) filter (where ${orderRequests.status} = 'completed')`,
      totalSpend: sql<string>`coalesce(sum(case when ${orderRequests.status} = 'completed' then ${orderRequests.totalAmount}::numeric else 0 end), 0)`,
    }).from(orderRequests).where(eq(orderRequests.userId, userId)).groupBy(orderRequests.buyerPhone),
    db.select({
      productId: productWarehouseStock.productId,
      warehouseId: productWarehouseStock.warehouseId,
      warehouseName: warehouses.name,
      isDefault: warehouses.isDefault,
      quantity: productWarehouseStock.quantity,
    }).from(productWarehouseStock).innerJoin(warehouses, and(
      eq(productWarehouseStock.warehouseId, warehouses.id),
      eq(productWarehouseStock.userId, warehouses.userId),
    )).where(eq(productWarehouseStock.userId, userId)).orderBy(desc(warehouses.isDefault), warehouses.name),
    db.select({
      id: productInventoryMovements.id,
      productName: products.name,
      sku: products.sku,
      warehouseName: warehouses.name,
      movementType: productInventoryMovements.movementType,
      quantity: productInventoryMovements.quantity,
      referenceCode: productInventoryMovements.referenceCode,
      note: productInventoryMovements.note,
      occurredAt: productInventoryMovements.occurredAt,
    }).from(productInventoryMovements).innerJoin(products, and(
      eq(productInventoryMovements.productId, products.id),
      eq(productInventoryMovements.userId, products.userId),
    )).innerJoin(warehouses, and(
      eq(productInventoryMovements.warehouseId, warehouses.id),
      eq(productInventoryMovements.userId, warehouses.userId),
    )).where(eq(productInventoryMovements.userId, userId)).orderBy(desc(productInventoryMovements.occurredAt)).limit(100),
  ])

  const orderIds = sellerOrders.map((order) => order.id)
  const items = orderIds.length
    ? await db.select().from(orderRequestItems).where(and(
        eq(orderRequestItems.userId, userId),
        inArray(orderRequestItems.orderRequestId, orderIds),
      ))
    : []

  const totalFor = (rows: { entryType: string; total: string }[], type: 'income' | 'expense') =>
    Number(rows.find((row) => row.entryType === type)?.total ?? 0)

  return {
    seller,
    products: sellerProducts.map((product) => {
      const stockByWarehouse = productStocks
        .filter((stock) => stock.productId === product.id)
        .map((stock) => ({ warehouseId: stock.warehouseId, warehouseName: stock.warehouseName, isDefault: stock.isDefault, quantity: stock.quantity }))
      return {
        ...product,
        price: Number(product.price),
        materialCost: Number(product.materialCost),
        laborCost: Number(product.laborCost),
        compareAtPrice: product.compareAtPrice === null ? null : Number(product.compareAtPrice),
        taxRate: Number(product.taxRate),
        stockQuantity: stockByWarehouse.length ? stockByWarehouse.reduce((total, stock) => total + stock.quantity, 0) : product.stockQuantity,
        stockByWarehouse,
      }
    }),
    orders: sellerOrders.map((order) => ({
      ...order,
      totalAmount: Number(order.totalAmount),
      items: items
        .filter((item) => item.orderRequestId === order.id)
        .map((item) => ({ ...item, unitPrice: Number(item.unitPrice), lineTotal: Number(item.lineTotal) })),
    })),
    financialEntries: sellerEntries.map((entry) => ({ ...entry, amount: Number(entry.amount) })),
    inventoryItems: materials.map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unitCost: Number(item.unitCost),
      reorderLevel: Number(item.reorderLevel),
    })),
    inventoryMovements: movements.map((movement) => ({
      ...movement,
      quantity: Number(movement.quantity),
      unitCost: Number(movement.unitCost),
    })),
    warehouses: sellerWarehouses,
    customers: sellerCustomers.map((customer) => {
      const totals = customerTotals.find((row) => row.phone === customer.phone)
      const orderCount = Number(totals?.orderCount ?? 0)
      const totalSpent = Number(totals?.totalSpend ?? 0)
      return {
        ...customer,
        orderCount,
        totalSpent,
        tier: orderCount >= 5 || totalSpent >= 5_000_000 ? 'Thân thiết' : orderCount >= 2 ? 'Quen thuộc' : 'Mới',
      }
    }),
    productInventoryMovements: productMovements,
    reports: {
      weeklyIncome: totalFor(weeklyTotals, 'income'),
      weeklyExpenses: totalFor(weeklyTotals, 'expense'),
      monthlyIncome: totalFor(monthlyTotals, 'income'),
      monthlyExpenses: totalFor(monthlyTotals, 'expense'),
    },
  }
}
