'use client'

type LabelProduct = { id: string; name: string; sku: string | null; barcode: string | null; price: number; unit: string }

export function PrintableSkuLabel({ product, shopName }: { product: LabelProduct | null; shopName: string }) {
  if (!product) return null

  return (
    <section className="print-sku-label" aria-label={`Nhãn SKU ${product.sku || product.name}`}>
      <span className="print-sku-brand">Gánh hàng rong · {shopName}</span>
      <strong className="print-sku-name">{product.name}</strong>
      <span className="print-sku-code">SKU: {product.sku || `GHR-${product.id.slice(0, 8).toUpperCase()}`}</span>
      {product.barcode ? <span className="print-sku-code">Mã vạch: {product.barcode}</span> : null}
      <span className="print-sku-price">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(product.price)} / {product.unit}</span>
    </section>
  )
}
