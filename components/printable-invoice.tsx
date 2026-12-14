import type { SellerSettings } from '@/lib/seller-settings'

type InvoiceOrder = {
  id: string
  buyerName: string
  buyerEmail: string
  buyerPhone: string
  totalAmount: number
  createdAt: Date
  items: { productName: string; quantity: number; unitPrice: number; lineTotal: number }[]
}

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export function PrintableInvoice({ order, shopName, contactPhone, settings, variant = 'invoice' }: {
  order: InvoiceOrder | null
  shopName: string
  contactPhone?: string | null
  settings?: SellerSettings
  variant?: 'invoice' | 'pick-list'
}) {
  if (!order) return null
  const isPickList = variant === 'pick-list'
  const address = [settings?.address, settings?.province, settings?.country].filter(Boolean).join(', ')
  return (
    <article className="print-invoice" aria-label={`${isPickList ? 'Phiếu nhặt hàng' : 'Bản in đơn hàng'} ${order.id.slice(0, 8)}`}>
      <header>
        {settings?.showInvoiceLogo && settings.logoUrl ? <img className="print-invoice-logo" src={settings.logoUrl} alt="Logo cửa hàng" /> : null}
        <p>GÁNH HÀNG RONG · {isPickList ? 'PHIẾU NHẶT HÀNG' : 'PHIẾU BÁN HÀNG'}</p>
        <h1>{settings?.businessName || shopName}</h1>
        <span>Đơn hàng #{order.id.slice(0, 8).toUpperCase()}</span>
        {contactPhone || settings?.adminEmail || address ? <div className="print-invoice-business-details">{contactPhone ? <span>Điện thoại cửa hàng: {contactPhone}</span> : null}{settings?.adminEmail ? <span>Email: {settings.adminEmail}</span> : null}{address ? <span>Địa chỉ: {address}</span> : null}</div> : null}
      </header>
      <div className="print-invoice-meta"><span>Ngày tạo: {new Date(order.createdAt).toLocaleString('vi-VN')}</span><span>Khách hàng: {order.buyerName}</span><span>Điện thoại: {order.buyerPhone}</span>{!isPickList ? <span>Email: {order.buyerEmail}</span> : null}</div>
      {isPickList ? <p className="print-pick-total">Tổng số mặt hàng cần lấy: <strong>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</strong></p> : null}
      <table><thead><tr><th>Sản phẩm</th><th>{isPickList ? 'Số lượng cần lấy' : 'SL'}</th>{!isPickList ? <><th>Đơn giá</th><th>Thành tiền</th></> : <th>Đã lấy</th>}</tr></thead><tbody>{order.items.map((item, index) => <tr key={`${order.id}-${index}`}><td>{item.productName}</td><td>{item.quantity}</td>{!isPickList ? <><td>{money.format(item.unitPrice)}</td><td>{money.format(item.lineTotal)}</td></> : <td>□</td>}</tr>)}</tbody>{!isPickList ? <tfoot><tr><th colSpan={3}>Tổng cộng</th><th>{money.format(order.totalAmount)}</th></tr></tfoot> : null}</table>
      {settings?.invoiceFooter ? <p className="print-invoice-footer">{settings.invoiceFooter}</p> : null}
      {!isPickList ? <p className="print-invoice-disclaimer">Phiếu bán hàng nội bộ, không thay thế hóa đơn điện tử theo quy định.</p> : null}
    </article>
  )
}
