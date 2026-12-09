'use client'

import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, ChevronUp, CircleHelp, ClipboardList, Package, Settings2, ShoppingBag, Wallet, Warehouse } from 'lucide-react'
import { SalesChart } from '@/components/sales-chart'
import type { SellerSection } from '@/components/seller-admin-sidebar'

type OverviewOrder = {
  id: string
  buyerName: string
  totalAmount: number
  status: string
  createdAt: Date
  items: { productName: string; quantity: number; lineTotal: number }[]
}

type OverviewEntry = { id: string; entryType: string; description: string; amount: number; entryDate: string }
type OverviewProduct = { id: string; name: string; stockQuantity: number }
type OverviewInventory = { id: string; name: string; quantity: number; unit: string; reorderLevel: number }
type OverviewMovement = { id: string; movementType: string; occurredAt: Date }
type DateRange = 'week' | 'month' | 'all'

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const dateRanges: Record<DateRange, string> = { week: '7 ngày qua', month: 'Tháng này', all: 'Toàn thời gian' }

function rangeStart(range: DateRange) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (range === 'week') today.setDate(today.getDate() - 6)
  if (range === 'month') today.setDate(1)
  return range === 'all' ? new Date(0) : today
}

export function SellerOverview({ shopName, orders, products, entries, inventoryItems, inventoryMovements, onNavigate }: {
  shopName: string
  orders: OverviewOrder[]
  products: OverviewProduct[]
  entries: OverviewEntry[]
  inventoryItems: OverviewInventory[]
  inventoryMovements: OverviewMovement[]
  onNavigate: (section: SellerSection) => void
}) {
  const [range, setRange] = useState<DateRange>('week')
  const [setupOpen, setSetupOpen] = useState(true)
  const start = useMemo(() => rangeStart(range), [range])
  const scopedOrders = useMemo(() => orders.filter((order) => new Date(order.createdAt) >= start), [orders, start])
  const scopedEntries = useMemo(() => entries.filter((entry) => new Date(`${entry.entryDate}T12:00:00`) >= start), [entries, start])
  const completedOrders = scopedOrders.filter((order) => order.status === 'completed')
  const validOrders = scopedOrders.filter((order) => order.status !== 'cancelled')
  const revenue = completedOrders.reduce((sum, order) => sum + order.totalAmount, 0)
  const unitsSold = completedOrders.reduce((sum, order) => sum + order.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0)
  const lowStockCount = inventoryItems.filter((item) => item.reorderLevel > 0 && item.quantity <= item.reorderLevel).length
  const latestOrders = [...scopedOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4)
  const latestEntries = [...scopedEntries].sort((a, b) => b.entryDate.localeCompare(a.entryDate)).slice(0, 3)
  const stockInCount = inventoryMovements.filter((movement) => movement.movementType === 'stock_in' && new Date(movement.occurredAt) >= start).length
  const cashInCount = scopedEntries.filter((entry) => entry.entryType === 'income').length
  const cashOutCount = scopedEntries.filter((entry) => entry.entryType === 'expense').length
  const topProducts = useMemo(() => {
    const totals = new Map<string, number>()
    completedOrders.forEach((order) => order.items.forEach((item) => totals.set(item.productName, (totals.get(item.productName) ?? 0) + item.quantity)))
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  }, [completedOrders])

  const setupSteps = [
    { label: 'Cập nhật thông tin cửa hàng', complete: Boolean(shopName.trim()), section: 'settings' as const, action: 'Thiết lập cửa hàng' },
    { label: 'Thêm sản phẩm đầu tiên', complete: products.length > 0, section: 'products' as const, action: 'Thêm sản phẩm' },
    { label: 'Thiết lập kho vật tư', complete: inventoryItems.length > 0, section: 'inventory' as const, action: 'Mở quản lý kho' },
    { label: 'Xử lý đơn hàng đầu tiên', complete: completedOrders.length > 0, section: 'orders' as const, action: 'Xem đơn hàng' },
    { label: 'Ghi nhận khoản thu hoặc chi', complete: entries.length > 0, section: 'finance' as const, action: 'Mở sổ quỹ' },
  ]
  const completedSetupSteps = setupSteps.filter((step) => step.complete).length
  const percent = Math.round((completedSetupSteps / setupSteps.length) * 100)

  return (
    <section className="workspace-panel admin-dashboard sapo-dashboard" aria-labelledby="workspace-overview-title">
      <header className="sapo-dashboard-heading">
        <div><p className="eyebrow">TỔNG QUAN CỬA HÀNG</p><h1 id="workspace-overview-title">Chào mừng trở lại, {shopName}</h1><p>Mỗi sản phẩm là một câu chuyện văn hóa. Hãy ghi chép hành trình sáng tạo và doanh thu của xưởng thật dễ dàng.</p></div>
        <button className="button button-primary" type="button" onClick={() => onNavigate('pos')}><ShoppingBag aria-hidden="true" /> Tạo đơn bán hàng</button>
      </header>

      <section className="admin-card" aria-labelledby="overview-assistant-title" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <div className="sapo-section-heading">
          <div><h2 id="overview-assistant-title">Làm việc cùng trợ lý AI</h2><p>Hỏi về sản phẩm, đơn hàng, tồn kho và thu chi của cửa hàng.</p></div>
          <button className="button button-outline" type="button" onClick={() => onNavigate('assistant')}>Mở trợ lý AI <ArrowRight aria-hidden="true" /></button>
        </div>
      </section>

      <section className="setup-card" aria-labelledby="setup-card-title">
        <button className="setup-card-toggle" type="button" aria-expanded={setupOpen} aria-controls="setup-card-content" onClick={() => setSetupOpen((open) => !open)}>
          <span className="setup-card-icon"><Settings2 aria-hidden="true" /></span>
          <span className="setup-card-heading"><strong id="setup-card-title">Cùng hoàn thiện cửa hàng</strong><small>Hoàn thành các bước thiết lập để bắt đầu vận hành thuận lợi.</small></span>
          <span className="setup-card-progress"><strong>{completedSetupSteps}/{setupSteps.length} bước</strong><span className="setup-progress-track"><span style={{ width: `${percent}%` }} /></span></span>
          {setupOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
        {setupOpen ? <div className="setup-card-content" id="setup-card-content">
          <div className="setup-steps-grid">{setupSteps.map((step) => <article className={`setup-step${step.complete ? ' is-complete' : ''}`} key={step.label}>
            <span className="setup-step-mark">{step.complete ? <Check aria-hidden="true" /> : <span />}</span>
            <span className="setup-step-copy"><strong>{step.label}</strong><small>{step.complete ? 'Đã hoàn thành' : 'Chưa hoàn thành'}</small></span>
            <button type="button" className="text-button" onClick={() => onNavigate(step.section)}>{step.complete ? 'Xem' : step.action}<ArrowRight aria-hidden="true" /></button>
          </article>)}</div>
        </div> : null}
      </section>

      <div className="sapo-dashboard-filters">
        <label><CalendarDays aria-hidden="true" /><span className="sr-only">Khoảng thời gian thống kê</span><select value={range} onChange={(event) => setRange(event.target.value as DateRange)}>{Object.entries(dateRanges).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <span className="sapo-range-note">Số liệu được tính từ đơn hàng, sổ quỹ và kho của cửa hàng.</span>
      </div>

      <section className="admin-card sapo-metrics-card" aria-labelledby="sales-summary-title">
        <div className="sapo-section-heading"><div><h2 id="sales-summary-title">Kết quả kinh doanh</h2><p>{dateRanges[range]}</p></div><button type="button" className="text-button" onClick={() => onNavigate('reports')}>Xem báo cáo <ArrowRight aria-hidden="true" /></button></div>
        <div className="sapo-metrics-grid">
          <article className="sapo-metric"><span>Doanh thu đơn hoàn tất</span><strong>{money.format(revenue)}</strong><small>{completedOrders.length} đơn đã hoàn tất</small></article>
          <article className="sapo-metric"><span>Tổng đơn hàng</span><strong>{validOrders.length}</strong><small>{scopedOrders.filter((order) => order.status === 'new').length} đơn chờ xác nhận</small></article>
          <article className="sapo-metric"><span>Giá trị trung bình đơn</span><strong>{money.format(completedOrders.length ? revenue / completedOrders.length : 0)}</strong><small>Tính trên đơn hoàn tất</small></article>
          <article className="sapo-metric"><span>Số lượng hàng đã bán</span><strong>{unitsSold}</strong><small>Sản phẩm trong đơn hoàn tất</small></article>
        </div>
      </section>

      <div className="sapo-dashboard-two-column">
        <section className="admin-card sapo-status-card" aria-labelledby="documents-to-handle-title">
          <div className="sapo-section-heading"><div><h2 id="documents-to-handle-title">Chứng từ cần xử lý</h2><p>Biểu mẫu được tạo từ dữ liệu thực của cửa hàng.</p></div><CircleHelp aria-label="Các chứng từ này là phiếu nội bộ; hóa đơn bán hàng nội bộ không thay thế hóa đơn điện tử." /></div>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('invoices')}><span>Đơn có thể in hóa đơn bán hàng</span><strong>{validOrders.length}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('inventory')}><span>Phiếu nhập kho</span><strong>{stockInCount}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('finance')}><span>Phiếu thu đã ghi nhận</span><strong>{cashInCount}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('finance')}><span>Phiếu chi đã ghi nhận</span><strong>{cashOutCount}</strong></button>
        </section>
        <section className="admin-card sapo-status-card" aria-labelledby="orders-to-handle-title">
          <div className="sapo-section-heading"><div><h2 id="orders-to-handle-title">Đơn hàng cần xử lý</h2><p>Tiến độ các đơn trong khoảng thời gian đã chọn.</p></div><button type="button" className="text-button" onClick={() => onNavigate('orders')}>Tất cả đơn <ArrowRight aria-hidden="true" /></button></div>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('processing')}><span>Chờ xác nhận</span><strong>{scopedOrders.filter((order) => order.status === 'new').length}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('orders')}><span>Đang xử lý</span><strong>{scopedOrders.filter((order) => order.status === 'accepted').length}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('orders')}><span>Đã hoàn tất</span><strong>{completedOrders.length}</strong></button>
          <button className="sapo-status-row" type="button" onClick={() => onNavigate('orders')}><span>Đơn đã hủy</span><strong>{scopedOrders.filter((order) => order.status === 'cancelled').length}</strong></button>
        </section>
      </div>

      <section className="admin-card sapo-chart-card" aria-labelledby="revenue-chart-title">
        <div className="sapo-section-heading"><div><h2 id="revenue-chart-title">Biểu đồ doanh thu</h2><p>So sánh các khoản thu và chi được ghi trong sổ quỹ.</p></div><button type="button" className="text-button" onClick={() => onNavigate('finance')}>Mở sổ quỹ <ArrowRight aria-hidden="true" /></button></div>
        <SalesChart entries={scopedEntries} />
      </section>

      <div className="sapo-dashboard-two-column sapo-bottom-grid">
        <section className="admin-card sapo-top-products" aria-labelledby="top-products-title">
          <div className="sapo-section-heading"><div><h2 id="top-products-title">Sản phẩm bán chạy</h2><p>Theo số lượng trong các đơn đã hoàn tất.</p></div><Package aria-hidden="true" /></div>
          {topProducts.length ? <ol>{topProducts.map(([productName, quantity], index) => <li key={productName}><span className="sapo-product-rank">{index + 1}</span><span className="sapo-product-name">{productName}</span><strong>{quantity} sp</strong></li>)}</ol> : <div className="sapo-empty-state"><ShoppingBag aria-hidden="true" /><strong>Chưa có dữ liệu bán hàng</strong><span>Sản phẩm sẽ xuất hiện sau khi có đơn hoàn tất.</span><button type="button" className="text-button" onClick={() => onNavigate('products')}>Quản lý sản phẩm <ArrowRight aria-hidden="true" /></button></div>}
        </section>
        <section className="admin-card sapo-activity-card" aria-labelledby="activity-feed-title">
          <div className="sapo-section-heading"><div><h2 id="activity-feed-title">Hoạt động gần đây</h2><p>Các cập nhật mới nhất từ cửa hàng.</p></div><Bell aria-hidden="true" /></div>
          {latestOrders.length || latestEntries.length ? <ul>{[...latestOrders.map((order) => ({ id: order.id, date: new Date(order.createdAt), title: `Đơn hàng #${order.id.slice(0, 8).toUpperCase()}`, detail: `${order.buyerName} · ${money.format(order.totalAmount)}`, type: order.status })), ...latestEntries.map((entry) => ({ id: entry.id, date: new Date(`${entry.entryDate}T12:00:00`), title: entry.entryType === 'income' ? 'Phiếu thu' : 'Phiếu chi', detail: `${entry.description} · ${money.format(entry.amount)}`, type: entry.entryType }))].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5).map((activity) => <li key={`${activity.type}-${activity.id}`}><span className="sapo-activity-dot" /><span className="sapo-activity-copy"><strong>{activity.title}</strong><small>{activity.detail}</small></span><time dateTime={activity.date.toISOString()}>{activity.date.toLocaleDateString('vi-VN')}</time></li>)}</ul> : <div className="sapo-empty-state"><ClipboardList aria-hidden="true" /><strong>Chưa có hoạt động</strong><span>Đơn hàng và giao dịch mới sẽ xuất hiện tại đây.</span></div>}
          <div className="sapo-shortcuts"><button type="button" onClick={() => onNavigate('inventory')}><Warehouse aria-hidden="true" /><span>Kho vật tư</span>{lowStockCount ? <b>{lowStockCount} sắp hết</b> : <ArrowUpRight aria-hidden="true" />}</button><button type="button" onClick={() => onNavigate('finance')}><Wallet aria-hidden="true" /><span>Sổ thu chi</span><ArrowDownRight aria-hidden="true" /></button></div>
        </section>
      </div>
    </section>
  )
}
