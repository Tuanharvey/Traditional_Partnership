import type { SellerSettings } from '@/lib/seller-settings'

type InventorySlipMovement = {
  itemName: string
  movementType: string
  quantity: number
  unitCost: number
  note: string
  occurredAt: Date
}

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export function PrintableInventorySlip({ movement, shopName, unit, contactPhone, settings }: {
  movement: InventorySlipMovement | null
  shopName: string
  unit: string
  contactPhone?: string | null
  settings?: SellerSettings
}) {
  if (!movement) return null
  const isStockIn = movement.movementType === 'stock_in'
  const total = movement.quantity * movement.unitCost
  const address = [settings?.address, settings?.province, settings?.country].filter(Boolean).join(', ')
  const businessName = settings?.businessName || shopName

  return (
    <article className="print-invoice" aria-label={`${isStockIn ? 'Phiếu nhập kho' : 'Phiếu xuất kho'} ${movement.itemName}`}>
      <header>
        {settings?.showInvoiceLogo && settings.logoUrl ? <img className="print-invoice-logo" src={settings.logoUrl} alt={`Logo ${businessName}`} /> : null}
        <p>GÁNH HÀNG RONG · CHỨNG TỪ NỘI BỘ</p>
        <h1>{businessName}</h1>
        {contactPhone ? <span>Điện thoại: {contactPhone}</span> : null}
        {address ? <span>Địa chỉ: {address}</span> : null}
        <span>{isStockIn ? 'PHIẾU NHẬP KHO' : 'PHIẾU XUẤT KHO'}</span>
      </header>
      <div className="print-invoice-meta">
        <span>Ngày ghi nhận: {new Date(movement.occurredAt).toLocaleString('vi-VN')}</span>
        <span>Người lập: {shopName}</span>
        <span>Kho: Kho cửa hàng</span>
        <span>Mã phiếu: {new Date(movement.occurredAt).getTime().toString(36).toUpperCase()}</span>
      </div>
      <table>
        <thead><tr><th>Vật tư</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
        <tbody><tr><td>{movement.itemName}</td><td>{movement.quantity} {unit}</td><td>{money.format(movement.unitCost)}</td><td>{money.format(total)}</td></tr></tbody>
        <tfoot><tr><th colSpan={3}>Tổng cộng</th><th>{money.format(total)}</th></tr></tfoot>
      </table>
      {movement.note ? <p>Ghi chú: {movement.note}</p> : null}
      <p className="print-document-signatures"><span>Người lập phiếu</span><span>Người giao/nhận</span><span>Thủ kho</span></p>
      {settings?.invoiceFooter ? <p className="print-invoice-footer">{settings.invoiceFooter}</p> : null}
      <p className="print-invoice-disclaimer">Chứng từ quản lý kho nội bộ, không thay thế chứng từ kế toán theo quy định.</p>
    </article>
  )
}
