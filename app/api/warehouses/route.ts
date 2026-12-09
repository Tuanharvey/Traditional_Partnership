import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { warehouses } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const warehouseSchema = z.object({
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().max(240).default(''),
}).strict()

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = warehouseSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Kiểm tra lại tên và địa chỉ kho.' }, { status: 400 })

  const userId = session.user.id
  const [existing] = await db.select({ id: warehouses.id }).from(warehouses).where(eq(warehouses.userId, userId)).limit(1)
  const [warehouse] = await db.insert(warehouses).values({
    id: randomUUID(),
    userId,
    name: parsed.data.name,
    address: parsed.data.address,
    isDefault: !existing,
  }).returning({ id: warehouses.id, name: warehouses.name, isDefault: warehouses.isDefault })

  return NextResponse.json(warehouse, { status: 201 })
}
