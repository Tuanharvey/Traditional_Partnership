import type { SellerSettings } from '@/lib/seller-settings'

type FinanceSlipEntry = {
  id: string
  entryType: string
  category: string
  description: string
  amount: number
  paymentMethod: string
  entryDate: string
}

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
const categoryLabels: Record<string, string> = {
  sales: 'Doanh thu bán hàng',
  materials: 'Nguyên vật liệu',
  labor: 'Nhân công',
  packaging: 'Bao bì và vận chuyển',
  operating: 'Vận hành xưởng',
  other: 'Khác',
}

export function PrintableFinanceSlip({ entry, shopName, contactPhone, settings }: {
  entry: FinanceSlipEntry | null
  shopName: string
  contactPhone?: string | null
  settings?: SellerSettings
}) {
  if (!entry) return null
  const isReceipt = entry.entryType === 'income'
  const date = new Date(`${entry.entryDate}T12:00:00`)
  const address = [settings?.address, settings?.province, settings?.country].filter(Boolean).join(', ')
  const businessName = settings?.businessName || shopName

  return (
    <article className="print-invoice" aria-label={`${isReceipt ? 'Phiếu thu' : 'Phiếu chi'} ${entry.id.slice(0, 8)}`}>
      <header>
        {settings?.showInvoiceLogo && settings.logoUrl ? <img className="print-invoice-logo" src={settings.logoUrl} alt={`Logo ${businessName}`} /> : null}
        <p>GÁNH HÀNG RONG · CHỨNG TỪ NỘI BỘ</p>
        <h1>{businessName}</h1>
        {contactPhone ? <span>Điện thoại: {contactPhone}</span> : null}
        {address ? <span>Địa chỉ: {address}</span> : null}
        <h2>{isReceipt ? 'PHIẾU THU' : 'PHIẾU CHI'}</h2>
      </header>
      <div className="print-invoice-meta">
        <span>Số phiếu: {entry.id.slice(0, 8).toUpperCase()}</span>
        <span>Ngày lập: {date.toLocaleDateString('vi-VN')}</span>
        <span>{isReceipt ? 'Người nộp tiền' : 'Người nhận tiền'}: {shopName}</span>
        <span>Hình thức: {entry.paymentMethod === 'cash' ? 'Tiền mặt' : 'Khác'}</span>
      </div>
      <p><strong>Lý do {isReceipt ? 'thu' : 'chi'}:</strong> {entry.description}</p>
      <p><strong>Danh mục:</strong> {categoryLabels[entry.category] ?? entry.category}</p>
      <p><strong>Số tiền:</strong> {money.format(entry.amount)}</p>
      <p className="finance-slip-amount-words">Số tiền bằng chữ: ........................................................................................................</p>
      <p className="print-document-signatures"><span>Người lập phiếu</span><span>{isReceipt ? 'Người nộp tiền' : 'Người nhận tiền'}</span><span>Thủ quỹ</span></p>
      {settings?.invoiceFooter ? <p className="print-invoice-footer">{settings.invoiceFooter}</p> : null}
      <p className="print-invoice-disclaimer">Phiếu thu/chi nội bộ, được lập từ sổ quỹ của cửa hàng.</p>
    </article>
  )
}
