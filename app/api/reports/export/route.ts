import { and, desc, eq, gte, lte } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { financialEntries } from '@/lib/db/schema'
import { getSession } from '@/lib/session'

const querySchema = z.object({
  kind: z.enum(['ledger', 'tax']),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rate: z.coerce.number().min(0).max(100).optional().default(0),
}).strict()

function csvCell(value: string | number) {
  const text = String(value)
  const safeText = typeof value === 'string' && /^[=+@-]/.test(text) ? `'${text}` : text
  return `"${safeText.replaceAll('"', '""')}"`
}

export async function GET(request: Request) {
  const session = await getSession()
  if (!session?.user) return NextResponse.json({ error: 'Vui lòng đăng nhập lại.' }, { status: 401 })

  const params = Object.fromEntries(new URL(request.url).searchParams.entries())
  const parsed = querySchema.safeParse(params)
  if (!parsed.success) return NextResponse.json({ error: 'Khoảng ngày hoặc loại bảng xuất không hợp lệ.' }, { status: 400 })

  const { from, to, kind, rate } = parsed.data
  const fromDate = new Date(`${from}T00:00:00.000Z`)
  const toDate = new Date(`${to}T00:00:00.000Z`)
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime()) || fromDate.toISOString().slice(0, 10) !== from || toDate.toISOString().slice(0, 10) !== to || from > to) {
    return NextResponse.json({ error: 'Ngày bắt đầu phải hợp lệ và không sau ngày kết thúc.' }, { status: 400 })
  }

  const entries = await db.select().from(financialEntries).where(and(
    eq(financialEntries.userId, session.user.id),
    gte(financialEntries.entryDate, from),
    lte(financialEntries.entryDate, to),
  )).orderBy(desc(financialEntries.entryDate)).limit(10001)

  if (entries.length > 10_000) return NextResponse.json({ error: 'Khoảng thời gian có quá nhiều dòng. Hãy chọn kỳ ngắn hơn.' }, { status: 413 })

  const income = entries.filter((entry) => entry.entryType === 'income').reduce((sum, entry) => sum + Number(entry.amount), 0)
  const expenses = entries.filter((entry) => entry.entryType === 'expense').reduce((sum, entry) => sum + Number(entry.amount), 0)
  const estimatedTax = Math.round(income * rate / 100)
  const rows: (string | number)[][] = kind === 'tax'
    ? [
        ['Gánh hàng rong — Bảng tổng hợp thuế tham khảo'],
        ['Kỳ báo cáo', `${from} đến ${to}`],
        ['Doanh thu ghi sổ (VNĐ)', income],
        ['Chi phí ghi sổ (VNĐ)', expenses],
        ['Chênh lệch thu chi tham khảo (VNĐ)', income - expenses],
        ['Tỷ lệ do người dùng chọn (%)', rate],
        ['Thuế ước tính trên doanh thu ghi sổ (VNĐ)', estimatedTax],
        ['Lưu ý', 'Bảng tham khảo, không phải tờ khai thuế chính thức; cần đối chiếu quy định và chứng từ.'],
        [],
        ['Ngày', 'Loại', 'Danh mục', 'Diễn giải', 'Số tiền (VNĐ)', 'Tỷ lệ đã chọn (%)', 'Thuế ước tính trên dòng thu (VNĐ)', 'Thanh toán'],
        ...entries.map((entry) => [
          entry.entryDate,
          entry.entryType === 'income' ? 'Thu' : 'Chi',
          entry.category,
          entry.description,
          Number(entry.amount),
          rate,
          entry.entryType === 'income' ? Math.round(Number(entry.amount) * rate / 100) : 0,
          entry.paymentMethod,
        ]),
      ]
    : [
        ['Gánh hàng rong — Sổ thu chi'],
        ['Kỳ báo cáo', `${from} đến ${to}`],
        ['Tổng thu (VNĐ)', income],
        ['Tổng chi (VNĐ)', expenses],
        ['Chênh lệch (VNĐ)', income - expenses],
        [],
        ['Ngày', 'Loại', 'Danh mục', 'Diễn giải', 'Số tiền (VNĐ)', 'Thanh toán'],
        ...entries.map((entry) => [entry.entryDate, entry.entryType === 'income' ? 'Thu' : 'Chi', entry.category, entry.description, Number(entry.amount), entry.paymentMethod]),
      ]

  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`
  const filename = `ganh-hang-rong-${kind}-${from}-${to}.csv`
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
