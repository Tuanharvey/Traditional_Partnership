import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { productMetafieldsSchema } from '@/lib/product-metafields'
import { getSession } from '@/lib/session'

const bodySchema = z.object({ metafields: productMetafieldsSchema }).strict()
type RouteContext = { params: Promise<{ id: string }> }

export async function PUT(request: Request, { params }: RouteContext) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const { id } = await params
  const body = await request.json().catch(() => null)
  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Kiểm tra lại tên và giá trị. Tên trường không được trùng nhau.' }, { status: 400 })

  const [updated] = await db.update(products)
    .set({ metafields: parsed.data.metafields, updatedAt: new Date() })
    .where(and(eq(products.id, id), eq(products.userId, session.user.id)))
    .returning({ id: products.id, metafields: products.metafields })

  if (!updated) return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 })
  return NextResponse.json({ metafields: updated.metafields })
}
