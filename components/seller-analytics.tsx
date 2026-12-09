'use client'

import { useMemo, useState } from 'react'
import { ArrowRight, CalendarDays, ChartNoAxesCombined, CircleHelp } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SellerSection } from '@/components/seller-admin-sidebar'

type AnalyticsOrder = {
  id: string
  totalAmount: number
  status: string
  createdAt: Date
  items: { productName: string; quantity: number; lineTotal: number }[]
}

type Period = '7' | '30' | '90'
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const integer = new Intl.NumberFormat('vi-VN')
const dateLabel = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' })

function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function SellerAnalytics({ orders, onNavigate }: { orders: AnalyticsOrder[]; onNavigate: (section: SellerSection) => void }) {
  const [period, setPeriod] = useState<Period>('30')
  const data = useMemo(() => {
    const days = Number(period)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const start = new Date(today)
    start.setDate(start.getDate() - days + 1)
    const end = new Date(today)
    end.setDate(end.getDate() + 1)
    const selected = orders.filter((order) => {
      const date = new Date(order.createdAt)
      return date >= start && date < end
    })
    const completed = selected.filter((order) => order.status === 'completed')
    const revenue = completed.reduce((sum, order) => sum + order.totalAmount, 0)
    const productTotals = new Map<string, { quantity: number; total: number }>()
    const points = Array.from({ length: days }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      return { key: dayKey(date), label: dateLabel.format(date), revenue: 0 }
    })
    const byDate = new Map(points.map((point) => [point.key, point]))
    completed.forEach((order) => {
      const point = byDate.get(dayKey(new Date(order.createdAt)))
      if (point) point.revenue += order.totalAmount
      order.items.forEach((item) => {
        const existing = productTotals.get(item.productName) ?? { quantity: 0, total: 0 }
        existing.quantity += item.quantity
        existing.total += item.lineTotal
        productTotals.set(item.productName, existing)
      })
    })
    return {
      start, today, selected, completed, revenue, points,
      products: [...productTotals.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 5),
      units: [...productTotals.values()].reduce((sum, product) => sum + product.quantity, 0),
    }
  }, [orders, period])

  const metrics = [
    { label: 'Doanh thu', value: currency.format(data.revenue), detail: 'Từ đơn hàng hoàn tất' },
    { label: 'Đơn hàng', value: integer.format(data.selected.filter((order) => order.status !== 'cancelled').length), detail: 'Không bao gồm đơn đã hủy' },
    { label: 'Giá trị đơn trung bình', value: currency.format(data.completed.length ? data.revenue / data.completed.length : 0), detail: 'Trên các đơn hoàn tất' },
    { label: 'Sản phẩm đã bán', value: integer.format(data.units), detail: 'Trong các đơn hoàn tất' },
  ]
  const statuses = [
    { label: 'Mới nhận', value: data.selected.filter((order) => order.status === 'new').length },
    { label: 'Đang xử lý', value: data.selected.filter((order) => order.status === 'accepted').length },
    { label: 'Hoàn tất', value: data.completed.length },
    { label: 'Đã hủy', value: data.selected.filter((order) => order.status === 'cancelled').length },
  ]

  return (
    <section className="workspace-panel analytics-page" aria-labelledby="analytics-title">
      <header className="analytics-heading">
        <div><p className="analytics-kicker">TỔNG QUAN KINH DOANH</p><h1 id="analytics-title">Phân tích</h1><p>Theo dõi hiệu quả cửa hàng và hiểu rõ hơn về doanh số của bạn.</p></div>
        <button className="analytics-action" type="button" onClick={() => onNavigate('reports')}>Xem báo cáo <ArrowRight aria-hidden="true" /></button>
      </header>
      <div className="analytics-toolbar">
        <label className="analytics-period"><CalendarDays aria-hidden="true" /><span className="sr-only">Khoảng thời gian phân tích</span><select value={period} onChange={(event) => setPeriod(event.target.value as Period)}><option value="7">7 ngày qua</option><option value="30">30 ngày qua</option><option value="90">90 ngày qua</option></select></label>
        <span>{dateLabel.format(data.start)} – {dateLabel.format(data.today)}</span>
      </div>
      <p className="analytics-data-note">Dữ liệu tính theo ngày tạo của tối đa 50 đơn hàng gần nhất. Các đơn cũ hơn chưa được tính.</p>
      <div className="analytics-metrics">{metrics.map((metric) => <article className="analytics-card analytics-metric" key={metric.label}><div className="analytics-label">{metric.label}<CircleHelp aria-hidden="true" /></div><strong>{metric.value}</strong><span>{metric.detail}</span></article>)}</div>
      <div className="analytics-layout">
        <section className="analytics-card analytics-chart-card" aria-labelledby="analytics-sales-title">
          <div className="analytics-card-heading"><div><h2 id="analytics-sales-title">Doanh thu theo thời gian</h2><p>Doanh thu từ đơn hàng hoàn tất</p></div><span className="analytics-tag">{period} ngày qua</span></div>
          <div className="analytics-chart-total"><strong>{currency.format(data.revenue)}</strong><span>Tổng doanh thu trong khoảng thời gian</span></div>
          <div className="analytics-chart" role="img" aria-label={`Biểu đồ doanh thu từ ${dateLabel.format(data.start)} đến ${dateLabel.format(data.today)}; tổng ${currency.format(data.revenue)}`}>
            <ResponsiveContainer width="100%" height="100%"><LineChart data={data.points} margin={{ top: 12, right: 10, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--analytics-border)" strokeDasharray="3 4" /><XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={32} tick={{ fill: 'var(--analytics-muted)', fontSize: 12 }} /><YAxis width={52} tickLine={false} axisLine={false} tick={{ fill: 'var(--analytics-muted)', fontSize: 12 }} tickFormatter={(value: number) => value >= 1000000 ? `${value / 1000000}tr` : value >= 1000 ? `${value / 1000}k` : String(value)} /><Tooltip formatter={(value) => [currency.format(Number(value)), 'Doanh thu']} labelFormatter={(label) => `Ngày ${label}`} /><Line type="monotone" dataKey="revenue" stroke="var(--analytics-accent)" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} /></LineChart></ResponsiveContainer>
          </div>
          {!data.completed.length ? <p className="analytics-chart-note">Chưa có đơn hoàn tất trong khoảng thời gian này.</p> : null}
        </section>
        <section className="analytics-card analytics-status-card" aria-labelledby="analytics-orders-title"><div className="analytics-card-heading"><div><h2 id="analytics-orders-title">Tình trạng đơn hàng</h2><p>Theo ngày tạo đơn</p></div></div><div className="analytics-status-total"><strong>{integer.format(data.selected.length)}</strong><span>đơn hàng</span></div><div className="analytics-status-list">{statuses.map((status) => <div key={status.label}><span>{status.label}</span><strong>{integer.format(status.value)}</strong></div>)}</div><button className="analytics-link" type="button" onClick={() => onNavigate('orders')}>Quản lý đơn hàng <ArrowRight aria-hidden="true" /></button></section>
      </div>
      <div className="analytics-layout analytics-bottom">
        <section className="analytics-card" aria-labelledby="analytics-products-title"><div className="analytics-card-heading"><div><h2 id="analytics-products-title">Sản phẩm bán chạy</h2><p>Xếp theo doanh thu từ đơn hoàn tất</p></div></div>{data.products.length ? <div className="analytics-products">{data.products.map(([name, product]) => <div className="analytics-product" key={name}><span><strong>{name}</strong><small>{integer.format(product.quantity)} sản phẩm đã bán</small></span><b>{currency.format(product.total)}</b></div>)}</div> : <div className="analytics-empty"><ChartNoAxesCombined aria-hidden="true" /><strong>Chưa có sản phẩm bán chạy</strong><p>Sản phẩm sẽ xuất hiện khi có đơn hàng hoàn tất.</p></div>}</section>
        <section className="analytics-card analytics-traffic" aria-labelledby="analytics-traffic-title"><div className="analytics-card-heading"><div><h2 id="analytics-traffic-title">Lưu lượng cửa hàng</h2><p>Phiên truy cập và tỷ lệ chuyển đổi</p></div></div><div className="analytics-empty"><ChartNoAxesCombined aria-hidden="true" /><strong>Chưa có dữ liệu tại đây</strong><p>Ứng dụng chưa kết nối số liệu truy cập theo từng cửa hàng. Các chỉ số này sẽ không được ước tính từ đơn hàng.</p></div></section>
      </div>
    </section>
  )
}
