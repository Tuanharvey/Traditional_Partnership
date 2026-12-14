'use client'

import { useState } from 'react'
import { FileText, PackageCheck, Printer, Receipt, Settings2, Wallet } from 'lucide-react'
import type { SellerSection } from '@/components/seller-admin-sidebar'
import type { SellerSettings } from '@/lib/seller-settings'

type TemplateOrder = {
  id: string
  buyerName: string
  buyerEmail: string
  buyerPhone: string
  note: string
  totalAmount: number
  status: string
  createdAt: Date
  items: { productName: string; quantity: number; unitPrice: number; lineTotal: number }[]
}
type TemplateMovement = { id: string; itemName: string; unit: string; movementType: string; quantity: number; unitCost: number; note: string; occurredAt: Date }
type TemplateEntry = { id: string; entryType: string; category: string; description: string; amount: number; paymentMethod: string; entryDate: string }
type TemplateId = 'invoice' | 'delivery' | 'stock-in' | 'stock-out' | 'receipt' | 'payment'
type TemplateDefinition = { id: TemplateId; group: string; title: string; description: string; section: SellerSection }

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const definitions: TemplateDefinition[] = [
  { id: 'invoice', group: 'Bán hàng', title: 'Hóa đơn bán hàng', description: 'Thông tin khách hàng, sản phẩm, số lượng và tổng tiền của đơn.', section: 'invoices' },
  { id: 'delivery', group: 'Bán hàng', title: 'Phiếu giao hàng', description: 'Phiếu bàn giao sản phẩm để đóng gói và giao cho khách.', section: 'orders' },
  { id: 'stock-in', group: 'Quản lý kho', title: 'Phiếu nhập kho', description: 'Mặt hàng, số lượng, đơn giá và ghi chú nhập kho.', section: 'inventory' },
  { id: 'stock-out', group: 'Quản lý kho', title: 'Phiếu xuất kho', description: 'Mặt hàng, số lượng và ghi chú xuất kho.', section: 'inventory' },
  { id: 'receipt', group: 'Phiếu thu', title: 'Phiếu thu', description: 'Người nộp, lý do thu, số tiền và ngày ghi nhận.', section: 'finance' },
  { id: 'payment', group: 'Phiếu chi', title: 'Phiếu chi', description: 'Người nhận, lý do chi, số tiền và ngày ghi nhận.', section: 'finance' },
]

export function SellerPrintTemplates({ shopName, contactPhone, settings, orders, movements, entries, onNavigate, onPrintOrder, onPrintMovement, onPrintEntry }: {
  shopName: string
  contactPhone?: string | null
  settings?: SellerSettings
  orders: TemplateOrder[]
  movements: TemplateMovement[]
  entries: TemplateEntry[]
  onNavigate: (section: SellerSection) => void
  onPrintOrder: (order: TemplateOrder, variant: 'invoice' | 'pick-list') => void
  onPrintMovement: (movement: TemplateMovement) => void
  onPrintEntry: (entry: TemplateEntry) => void
}) {
  const [selectedId, setSelectedId] = useState<TemplateId>('invoice')
  const [printingSample, setPrintingSample] = useState(false)
  const orderedOrders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const orderedMovements = [...movements].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
  const orderedEntries = [...entries].sort((a, b) => b.entryDate.localeCompare(a.entryDate))
  const selected = definitions.find((template) => template.id === selectedId) ?? definitions[0]
  const storeAddress = [settings?.address, settings?.province, settings?.country].filter(Boolean).join(', ')
  const isOrderTemplate = selectedId === 'invoice' || selectedId === 'delivery'
  const isMovementTemplate = selectedId === 'stock-in' || selectedId === 'stock-out'
  const recordOrder = isOrderTemplate ? orderedOrders[0] : undefined
  const recordMovement = isMovementTemplate ? orderedMovements.find((movement) => movement.movementType === (selectedId === 'stock-in' ? 'stock_in' : 'stock_out')) : undefined
  const recordEntry = selectedId === 'receipt' || selectedId === 'payment' ? orderedEntries.find((entry) => entry.entryType === (selectedId === 'receipt' ? 'income' : 'expense')) : undefined
  const hasRecord = Boolean(recordOrder || recordMovement || recordEntry)
  const previewOrder: TemplateOrder | undefined = isOrderTemplate ? recordOrder ?? {
    id: 'SAMPLE-001', buyerName: 'Khách hàng mẫu', buyerEmail: '', buyerPhone: '09xx xxx xxx', note: '', status: 'completed',
    createdAt: new Date(), totalAmount: 590000,
    items: [{ productName: 'Bình gốm thủ công', quantity: 1, unitPrice: 350000, lineTotal: 350000 }, { productName: 'Bộ chén men lam', quantity: 2, unitPrice: 120000, lineTotal: 240000 }],
  } : undefined
  const previewMovement: TemplateMovement | undefined = isMovementTemplate ? recordMovement ?? {
    id: 'SAMPLE-STOCK', itemName: 'Đất sét trắng', unit: 'kg', movementType: selectedId === 'stock-in' ? 'stock_in' : 'stock_out',
    quantity: 5, unitCost: 30000, note: 'Dữ liệu minh họa', occurredAt: new Date(),
  } : undefined
  const previewEntry: TemplateEntry | undefined = selectedId === 'receipt' || selectedId === 'payment' ? recordEntry ?? {
    id: 'SAMPLE-CASH', entryType: selectedId === 'receipt' ? 'income' : 'expense', category: 'other',
    description: selectedId === 'receipt' ? 'Thu bán sản phẩm mẫu' : 'Chi phí vận hành mẫu', amount: 250000,
    paymentMethod: 'cash', entryDate: new Date().toISOString().slice(0, 10),
  } : undefined
  const countFor = (id: TemplateId) => {
    if (id === 'invoice' || id === 'delivery') return orders.length
    if (id === 'stock-in') return movements.filter((movement) => movement.movementType === 'stock_in').length
    if (id === 'stock-out') return movements.filter((movement) => movement.movementType === 'stock_out').length
    return entries.filter((entry) => entry.entryType === (id === 'receipt' ? 'income' : 'expense')).length
  }

  function printSelected() {
    if (recordOrder) onPrintOrder(recordOrder, selectedId === 'delivery' ? 'pick-list' : 'invoice')
    else if (recordMovement) onPrintMovement(recordMovement)
    else if (recordEntry) onPrintEntry(recordEntry)
  }

  function printPreview() {
    if (hasRecord) {
      printSelected()
      return
    }
    setPrintingSample(true)
    window.setTimeout(() => window.print(), 80)
    window.setTimeout(() => setPrintingSample(false), 1000)
  }

  return (
    <section className="workspace-panel seller-print-templates" aria-labelledby="templates-title">
      <header className="panel-heading">
        <div><p className="eyebrow">BIỂU MẪU CHỨNG TỪ</p><h2 id="templates-title">Mẫu in</h2><p className="panel-description">Chọn loại chứng từ để xem trước, sau đó in từ đơn hàng, sổ kho hoặc sổ thu chi thực tế.</p></div>
        <button className="button button-outline" type="button" onClick={() => onNavigate('settings')}><Settings2 aria-hidden="true" /> Sửa mẫu in</button>
      </header>
      <div className="template-help-note"><FileText aria-hidden="true" /><span>Logo, thông tin cửa hàng và ghi chú cuối phiếu có thể chỉnh trong phần cấu hình chung. Hóa đơn bán hàng ở đây là chứng từ nội bộ, không thay thế hóa đơn điện tử.</span></div>
      <div className="print-template-workspace">
        <nav className="print-template-catalog" aria-label="Danh mục mẫu chứng từ">
          {['Bán hàng', 'Quản lý kho', 'Phiếu thu', 'Phiếu chi'].map((group) => {
            const groupTemplates = definitions.filter((template) => template.group === group)
            const GroupIcon = group === 'Bán hàng' ? Receipt : group === 'Quản lý kho' ? PackageCheck : Wallet
            return <section className="print-template-group" key={group} aria-labelledby={`template-group-${group}`}>
              <h3 id={`template-group-${group}`}><GroupIcon aria-hidden="true" />{group}</h3>
              {groupTemplates.map((template) => <button className={`print-template-item${selectedId === template.id ? ' is-selected' : ''}`} type="button" key={template.id} onClick={() => { setSelectedId(template.id); setPrintingSample(false) }} aria-pressed={selectedId === template.id}>
                <span className="print-template-item-copy"><strong>{template.title}</strong><small>{template.description}</small></span><span className="print-template-count">{countFor(template.id)}</span>
              </button>)}
            </section>
          })}
        </nav>
        <section className="print-template-preview-card" aria-labelledby="print-preview-title">
          <div className="print-preview-heading"><div><p className="eyebrow">XEM TRƯỚC</p><h3 id="print-preview-title">{selected.title}</h3></div><button className="button button-primary" type="button" onClick={printPreview}><Printer aria-hidden="true" /> In thử</button></div>
          {!hasRecord ? <p className="template-demo-note">Bản xem trước minh họa · Số liệu dưới đây không phải giao dịch thật.</p> : null}
          {previewOrder ? <article className={`template-paper${printingSample && !hasRecord ? ' printing-demo' : ''}`}>
            {printingSample && !hasRecord ? <p className="template-paper-demo-label">BẢN MẪU — DỮ LIỆU MINH HỌA, KHÔNG PHẢI CHỨNG TỪ GIAO DỊCH</p> : null}
            <div className="template-paper-business">{settings?.showInvoiceLogo && settings.logoUrl ? <img className="template-paper-logo" src={settings.logoUrl} alt={`Logo ${settings.businessName || shopName}`} /> : null}<span>GÁNH HÀNG RONG</span><strong>{settings?.businessName || shopName}</strong><small>CHỨNG TỪ BÁN HÀNG</small></div>
            {contactPhone || settings?.adminEmail || storeAddress ? <p className="template-paper-business-details">{contactPhone ? `Điện thoại: ${contactPhone}` : ''}{settings?.adminEmail ? ` · ${settings.adminEmail}` : ''}{storeAddress ? ` · ${storeAddress}` : ''}</p> : null}
            <div className="template-paper-meta"><span>Mã đơn: <strong>#{previewOrder.id.slice(0, 8).toUpperCase()}</strong></span><span>Ngày tạo: <strong>{new Date(previewOrder.createdAt).toLocaleDateString('vi-VN')}</strong></span></div>
            <h4>{selected.title.toLocaleUpperCase('vi')}</h4>
            <p className="template-paper-detail">Khách hàng: <strong>{previewOrder.buyerName}</strong><br />Điện thoại: {previewOrder.buyerPhone || 'Chưa cung cấp'}</p>
            <table><thead><tr><th>Tên sản phẩm</th><th>SL</th>{selectedId === 'invoice' ? <><th>Đơn giá</th><th>Thành tiền</th></> : null}</tr></thead><tbody>{previewOrder.items.map((item, index) => <tr key={`${previewOrder.id}-${index}`}><td>{item.productName}</td><td>{item.quantity}</td>{selectedId === 'invoice' ? <><td>{money.format(item.unitPrice)}</td><td>{money.format(item.lineTotal)}</td></> : null}</tr>)}</tbody></table>
            <div className="template-paper-total"><span>Tổng cộng</span><strong>{money.format(previewOrder.totalAmount)}</strong></div>
            <p className="template-paper-signatures"><span>Người lập phiếu</span><span>Người nhận hàng</span></p>
            {settings?.invoiceFooter ? <p className="template-paper-footer">{settings.invoiceFooter}</p> : null}
          </article> : null}
          {previewMovement ? <article className={`template-paper${printingSample && !hasRecord ? ' printing-demo' : ''}`}>
            {printingSample && !hasRecord ? <p className="template-paper-demo-label">BẢN MẪU — DỮ LIỆU MINH HỌA, KHÔNG PHẢI CHỨNG TỪ GIAO DỊCH</p> : null}
            <div className="template-paper-business"><span>GÁNH HÀNG RONG</span><strong>{settings?.businessName || shopName}</strong><small>CHỨNG TỪ QUẢN LÝ KHO</small></div>
            <h4>{selected.title.toLocaleUpperCase('vi')}</h4>
            <div className="template-paper-meta"><span>Ngày ghi nhận: <strong>{new Date(previewMovement.occurredAt).toLocaleDateString('vi-VN')}</strong></span><span>Kho: <strong>Kho cửa hàng</strong></span></div>
            <table><thead><tr><th>Tên vật tư</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead><tbody><tr><td>{previewMovement.itemName}</td><td>{previewMovement.quantity} {previewMovement.unit}</td><td>{money.format(previewMovement.unitCost)}</td><td>{money.format(previewMovement.quantity * previewMovement.unitCost)}</td></tr></tbody></table>
            <p className="template-paper-detail">Ghi chú: {previewMovement.note || '—'}</p><p className="template-paper-signatures"><span>Người lập phiếu</span><span>Người giao / nhận</span><span>Thủ kho</span></p>
          </article> : null}
          {previewEntry ? <article className={`template-paper cash-voucher-preview${printingSample && !hasRecord ? ' printing-demo' : ''}`}>
            {printingSample && !hasRecord ? <p className="template-paper-demo-label">BẢN MẪU — DỮ LIỆU MINH HỌA, KHÔNG PHẢI CHỨNG TỪ GIAO DỊCH</p> : null}
            <div className="template-paper-business">{settings?.showInvoiceLogo && settings.logoUrl ? <img className="template-paper-logo" src={settings.logoUrl} alt={`Logo ${settings.businessName || shopName}`} /> : null}<span>GÁNH HÀNG RONG</span><strong>{settings?.businessName || shopName}</strong><small>CHỨNG TỪ NỘI BỘ</small></div>
            {contactPhone || storeAddress ? <p className="template-paper-business-details">{contactPhone ? `Điện thoại: ${contactPhone}` : ''}{storeAddress ? ` · ${storeAddress}` : ''}</p> : null}
            <h4>{selected.title.toLocaleUpperCase('vi')}</h4>
            <div className="template-paper-meta"><span>Số phiếu: <strong>{previewEntry.entryDate.replaceAll('-', '')}</strong></span><span>Ngày lập: <strong>{new Date(`${previewEntry.entryDate}T12:00:00`).toLocaleDateString('vi-VN')}</strong></span></div>
            <dl><div><dt>{previewEntry.entryType === 'income' ? 'Người nộp tiền' : 'Người nhận tiền'}</dt><dd>{shopName}</dd></div><div><dt>Lý do {previewEntry.entryType === 'income' ? 'thu' : 'chi'}</dt><dd>{previewEntry.description}</dd></div><div><dt>Số tiền</dt><dd><strong>{money.format(previewEntry.amount)}</strong></dd></div><div><dt>Phương thức</dt><dd>{previewEntry.paymentMethod === 'cash' ? 'Tiền mặt' : 'Khác'}</dd></div></dl>
            <p className="template-paper-signatures"><span>Người lập phiếu</span><span>Người nộp / nhận tiền</span><span>Thủ quỹ</span></p>
          </article> : null}
        </section>
      </div>
    </section>
  )
}
