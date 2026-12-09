import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { customers } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const customerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(32),
  email: z.union([z.literal(''), z.string().trim().email().max(254)]).default(''),
  address: z.string().trim().max(240).default(''),
  note: z.string().trim().max(500).default(''),
}).strict()

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = customerSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Kiểm tra lại tên, số điện thoại và email khách hàng.' }, { status: 400 })

  const userId = session.user.id
  const phone = parsed.data.phone.replace(/\s+/g, ' ')
  try {
    const [existing] = await db.select({ id: customers.id }).from(customers).where(and(
      eq(customers.userId, userId), eq(customers.phone, phone),
    )).limit(1)

    if (existing) {
      await db.update(customers).set({ ...parsed.data, phone, updatedAt: new Date() }).where(and(
        eq(customers.id, existing.id), eq(customers.userId, userId),
      ))
      return NextResponse.json({ id: existing.id, updated: true })
    }

    const [customer] = await db.insert(customers).values({
      id: randomUUID(), userId, ...parsed.data, phone,
    }).returning({ id: customers.id })
    return NextResponse.json({ id: customer.id, updated: false }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Số điện thoại này vừa được lưu. Hãy tải lại danh sách khách hàng.' }, { status: 409 })
  }
}
