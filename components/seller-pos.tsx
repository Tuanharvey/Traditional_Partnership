'use client'

import { useMemo, useState } from 'react'
import { Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react'
import { shippingMethods, type ShippingMethod } from '@/lib/shipping'

type Product = { id: string; name: string; price: number; stockQuantity: number; imageUrls: string[]; status: string; category: string }
type CartLine = { productId: string; quantity: number }

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

export function SellerPos({ products, onCreateOrder }: {
  products: Product[]
  onCreateOrder: (payload: {
    buyerName: string
    buyerEmail: string
    buyerPhone: string
    items: CartLine[]
    deliveryInfo: { method: ShippingMethod; address: string; carrier: '' }
  }) => Promise<boolean>
}) {
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState<CartLine[]>([])
  const [buyerName, setBuyerName] = useState('')
  const [buyerEmail, setBuyerEmail] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('standard')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [pending, setPending] = useState(false)
  const publishedProducts = products.filter((product) => product.status === 'published' && product.stockQuantity > 0)
  const visibleProducts = publishedProducts.filter((product) => product.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')))
  const lines = useMemo(() => cart.map((line) => ({ ...line, product: products.find((product) => product.id === line.productId) })).filter((line) => line.product), [cart, products])
  const total = lines.reduce((sum, line) => sum + line.product!.price * line.quantity, 0)

  function changeQuantity(productId: string, delta: number) {
    const product = products.find((item) => item.id === productId)
    if (!product) return
    setCart((current) => {
      const existing = current.find((line) => line.productId === productId)
      if (!existing && delta > 0) return [...current, { productId, quantity: 1 }]
      return current.map((line) => line.productId === productId
        ? { ...line, quantity: Math.min(product.stockQuantity, Math.max(0, line.quantity + delta)) }
        : line).filter((line) => line.quantity > 0)
    })
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cart.length) return
    setPending(true)
    try {
      const created = await onCreateOrder({
        buyerName,
        buyerEmail,
        buyerPhone,
        items: cart,
        deliveryInfo: { method: shippingMethod, address: deliveryAddress.trim(), carrier: '' },
      })
      if (created) {
        setCart([])
        setBuyerName('')
        setBuyerEmail('')
        setBuyerPhone('')
        setShippingMethod('standard')
        setDeliveryAddress('')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="workspace-panel pos-panel" aria-labelledby="pos-title">
      <div className="panel-heading">
        <div><p className="eyebrow">QUẦY BÁN HÀNG</p><h2 id="pos-title">Tạo đơn tại quầy</h2><p className="panel-description">Chọn sản phẩm còn hàng, nhập thông tin khách rồi tạo đơn để tiếp tục xử lý và in phiếu.</p></div>
        <span className="result-count">{publishedProducts.length} sản phẩm sẵn bán</span>
      </div>
      <div className="pos-layout">
        <div className="pos-catalog">
          <label className="pos-search"><Search aria-hidden="true" /><span className="sr-only">Tìm sản phẩm</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm tên sản phẩm…" /></label>
          {visibleProducts.length ? <div className="pos-product-grid">{visibleProducts.map((product) => (
            <button className="pos-product-card" key={product.id} type="button" onClick={() => changeQuantity(product.id, 1)}>
              <span className="pos-product-image">{product.imageUrls[0] ? <img src={product.imageUrls[0]} alt="" /> : <span aria-hidden="true">GHR</span>}</span>
              <strong>{product.name}</strong><span>{money.format(product.price)}</span><small>Còn {product.stockQuantity}</small>
            </button>
          ))}</div> : <div className="empty-state compact-empty"><h3>Chưa có sản phẩm đang bán</h3><p>Đăng sản phẩm và cập nhật tồn kho để bắt đầu tạo đơn tại quầy.</p></div>}
        </div>
        <form className="pos-cart" onSubmit={submit}>
          <div className="pos-cart-title"><ShoppingCart aria-hidden="true" /><h3>Đơn hàng mới</h3><span>{cart.reduce((count, line) => count + line.quantity, 0)}</span></div>
          {lines.length ? <div className="pos-cart-lines">{lines.map((line) => (
            <div className="pos-cart-line" key={line.productId}>
              <div><strong>{line.product!.name}</strong><span>{money.format(line.product!.price)}</span></div>
              <div className="quantity-control"><button type="button" aria-label={`Giảm ${line.product!.name}`} onClick={() => changeQuantity(line.productId, -1)}><Minus aria-hidden="true" /></button><span>{line.quantity}</span><button type="button" aria-label={`Tăng ${line.product!.name}`} onClick={() => changeQuantity(line.productId, 1)}><Plus aria-hidden="true" /></button><button type="button" aria-label={`Xóa ${line.product!.name}`} onClick={() => setCart((current) => current.filter((item) => item.productId !== line.productId))}><Trash2 aria-hidden="true" /></button></div>
            </div>
          ))}</div> : <div className="pos-empty-cart"><ShoppingCart aria-hidden="true" /><span>Chọn sản phẩm để thêm vào đơn</span></div>}
          <div className="pos-total"><span>Tạm tính</span><strong>{money.format(total)}</strong></div>
          <div className="field"><label htmlFor="pos-buyer">Tên khách hàng</label><input id="pos-buyer" value={buyerName} onChange={(event) => setBuyerName(event.target.value)} minLength={2} maxLength={120} required /></div>
          <div className="field"><label htmlFor="pos-phone">Số điện thoại</label><input id="pos-phone" type="tel" value={buyerPhone} onChange={(event) => setBuyerPhone(event.target.value)} minLength={8} maxLength={32} required /></div>
          <div className="field"><label htmlFor="pos-email">Email nhận xác nhận</label><input id="pos-email" type="email" value={buyerEmail} onChange={(event) => setBuyerEmail(event.target.value)} maxLength={254} required /></div>
          <div className="pos-shipping-fields">
            <div className="field"><label htmlFor="pos-shipping-method">Phương thức vận chuyển</label><select id="pos-shipping-method" value={shippingMethod} onChange={(event) => setShippingMethod(event.target.value as ShippingMethod)}>{shippingMethods.map((method) => <option key={method.value} value={method.value}>{method.label}</option>)}</select></div>
            {shippingMethod !== 'pickup' ? <div className="field"><label htmlFor="pos-delivery-address">Địa chỉ nhận hàng</label><textarea id="pos-delivery-address" value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} minLength={8} maxLength={500} rows={2} required placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" /></div> : <p className="pos-shipping-note">Khách sẽ nhận hàng tại cửa hàng; không cần nhập địa chỉ giao hàng.</p>}
            <p className="pos-shipping-note">Chưa liên kết hãng vận chuyển. Đơn vị giao hàng có thể được bổ sung sau.</p>
          </div>
          <p className="pos-note">Đơn được lưu dưới dạng yêu cầu mới; chưa ghi nhận thanh toán hay kết nối chuyển khoản.</p>
          <button className="button button-primary button-full" type="submit" disabled={!cart.length || pending}>{pending ? 'Đang tạo đơn…' : 'Tạo đơn tại quầy'}</button>
        </form>
      </div>
    </section>
  )
}
