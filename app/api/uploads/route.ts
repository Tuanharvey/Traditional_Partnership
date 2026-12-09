import { randomUUID } from 'node:crypto'
import { del, get, put } from '@vercel/blob'
import { NextResponse } from 'next/server'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { products } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const imageTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
  ['image/bmp', 'bmp'],
])
const maximumImageSize = 5 * 1024 * 1024
const deleteSchema = z.object({ urls: z.array(z.string().trim().min(1).max(2048)).min(1).max(6) }).strict()
const productBlobPathPattern = /^products\/[a-zA-Z0-9_-]+\/[a-f0-9-]+\.(jpg|png|webp|gif|avif|bmp)$/i

async function hasImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const starts = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte)
  if (file.type === 'image/jpeg') return starts(0xff, 0xd8, 0xff)
  if (file.type === 'image/png') return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
  if (file.type === 'image/gif') return starts(0x47, 0x49, 0x46, 0x38)
  if (file.type === 'image/webp') return starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  if (file.type === 'image/bmp') return starts(0x42, 0x4d)
  if (file.type === 'image/avif') return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70 && bytes.slice(8, 12).some((byte) => byte === 0x61)
  return false
}

function uploadErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : ''
  if (/private.*store|store.*private|access.*public/.test(message)) {
    return 'Kho Blob đang ở chế độ riêng tư. Ảnh sản phẩm cần một Blob store công khai để khách xem được; hãy chuyển hoặc kết nối store công khai rồi thử lại.'
  }
  if (/token|unauthorized|forbidden|permission/.test(message)) {
    return 'Blob chưa cấp quyền ghi ảnh cho môi trường này. Kiểm tra kết nối Blob trong phần cấu hình dự án rồi thử lại.'
  }
  return 'Blob chưa nhận được ảnh. Hãy thử ảnh JPG, PNG hoặc WebP dưới 5 MB; nếu lỗi tiếp tục, kiểm tra kết nối Blob của dự án.'
}

export async function POST(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Không đọc được tệp gửi lên. Hãy chọn lại ảnh và thử lại.' }, { status: 400 })
  }
  const file = formData.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Chưa chọn ảnh.' }, { status: 400 })

  const extension = imageTypes.get(file.type)
  if (!extension || file.size === 0 || file.size > maximumImageSize) {
    return NextResponse.json({ error: 'Ảnh cần thuộc JPG, PNG, WebP, GIF, AVIF hoặc BMP và không vượt quá 5 MB.' }, { status: 400 })
  }
  if (!await hasImageSignature(file)) return NextResponse.json({ error: 'Định dạng tệp không khớp với nội dung ảnh. Hãy xuất ảnh thành JPG hoặc PNG rồi thử lại.' }, { status: 415 })

  const purpose = formData.get('purpose') === 'seller-logo' ? 'seller-logo' : 'product'
  const folder = purpose === 'seller-logo'
    ? `seller-logos/${encodeURIComponent(session.user.id)}`
    : `products/${session.user.id}`

  try {
    const blob = await put(`${folder}/${randomUUID()}.${extension}`, file, {
      access: purpose === 'seller-logo' ? 'public' : 'private',
      addRandomSuffix: false,
      contentType: file.type,
    })
    const imageUrl = purpose === 'seller-logo'
      ? blob.url
      : `/api/uploads?pathname=${encodeURIComponent(blob.pathname)}`
    return NextResponse.json({ url: imageUrl }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[product-upload] Blob rejected an image upload', { errorType: error instanceof Error ? error.name : 'UnknownError' })
    return NextResponse.json({ error: uploadErrorMessage(error) }, { status: 503 })
  }
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const pathname = requestUrl.searchParams.get('pathname')
  if (!pathname || !productBlobPathPattern.test(pathname)) return new NextResponse(null, { status: 404 })

  const imageUrl = `/api/uploads?pathname=${encodeURIComponent(pathname)}`
  const [product] = await db.select({ userId: products.userId, status: products.status })
    .from(products)
    .where(sql`${products.imageUrls} @> ${JSON.stringify([imageUrl])}::jsonb`)
    .limit(1)
  if (!product) return new NextResponse(null, { status: 404 })

  if (product.status !== 'published') {
    const session = await getSession()
    if (session?.user?.id !== product.userId) return new NextResponse(null, { status: 404 })
  }

  try {
    const blob = await get(pathname, { access: 'private' })
    if (!blob || blob.statusCode !== 200) return new NextResponse(null, { status: 404 })
    return new NextResponse(blob.stream, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Type': blob.blob.contentType,
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}

export async function DELETE(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const parsed = deleteSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Danh sách ảnh cần xóa không hợp lệ.' }, { status: 400 })

  const baseUrl = new URL(request.url)
  const blobTargets: string[] = []
  for (const value of parsed.data.urls) {
    try {
      const url = new URL(value, baseUrl)
      if (url.origin === baseUrl.origin && url.pathname === '/api/uploads') {
        const pathname = url.searchParams.get('pathname')
        if (!pathname || !productBlobPathPattern.test(pathname) || !pathname.startsWith(`products/${session.user.id}/`)) {
          return NextResponse.json({ error: 'Chỉ có thể xóa ảnh do cửa hàng của bạn tải lên.' }, { status: 403 })
        }
        blobTargets.push(pathname)
        continue
      }
      if (url.protocol === 'https:' && url.hostname.endsWith('.blob.vercel-storage.com') && url.pathname.startsWith(`/products/${session.user.id}/`)) {
        blobTargets.push(url.toString())
        continue
      }
    } catch {
      return NextResponse.json({ error: 'Danh sách ảnh cần xóa không hợp lệ.' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Chỉ có thể xóa ảnh do cửa hàng của bạn tải lên.' }, { status: 403 })
  }

  const savedProducts = await db.select({ imageUrls: products.imageUrls }).from(products).where(eq(products.userId, session.user.id))
  const referencedUrls = new Set(savedProducts.flatMap((product) => product.imageUrls))
  if (parsed.data.urls.some((url) => referencedUrls.has(url))) {
    return NextResponse.json({ error: 'Ảnh đang được sản phẩm sử dụng nên không thể xóa.' }, { status: 409 })
  }

  try {
    await del(blobTargets)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Không thể dọn ảnh tải lên chưa được lưu.' }, { status: 503 })
  }
}
