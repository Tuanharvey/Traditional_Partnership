'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Plus, Upload } from 'lucide-react'

type Warehouse = { id: string; name: string; address: string; isDefault: boolean }
type Product = {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  unit: string
  stockByWarehouse: { warehouseId: string; warehouseName: string; isDefault: boolean; quantity: number }[]
}
type Movement = {
  id: string
  productName: string
  sku: string | null
  warehouseName: string
  movementType: string
  quantity: number
  referenceCode: string
  note: string
  occurredAt: Date
}

function parseCsv(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (character === '"' && quoted && source[index + 1] === '"') {
      cell += '"'
      index += 1
    } else if (character === '"') {
      quoted = !quoted
    } else if (character === ',' && !quoted) {
      row.push(cell)
      cell = ''
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell)
      if (row.some((value) => value.trim())) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += character
    }
  }
  row.push(cell)
  if (row.some((value) => value.trim())) rows.push(row)
  return rows
}

export function ProductWarehouseManager({ products, warehouses, movements }: {
  products: Product[]
  warehouses: Warehouse[]
  movements: Movement[]
}) {
  const router = useRouter()
  const [selectedWarehouse, setSelectedWarehouse] = useState(warehouses.find((warehouse) => warehouse.isDefault)?.id ?? warehouses[0]?.id ?? '')
  const [selectedProduct, setSelectedProduct] = useState(products[0]?.id ?? '')
  const [destinationWarehouse, setDestinationWarehouse] = useState(warehouses.find((warehouse) => warehouse.id !== selectedWarehouse)?.id ?? '')
  const [movementType, setMovementType] = useState<'stock_in' | 'stock_out' | 'transfer'>('stock_in')
  const [quantity, setQuantity] = useState('')
  const [referenceCode, setReferenceCode] = useState('')
  const [note, setNote] = useState('')
  const [warehouseName, setWarehouseName] = useState('')
  const [warehouseAddress, setWarehouseAddress] = useState('')
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState('')

  async function saveWarehouse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setFeedback('')
    try {
      const response = await fetch('/api/warehouses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: warehouseName, address: warehouseAddress }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể tạo kho.')
      setWarehouseName('')
      setWarehouseAddress('')
      setSelectedWarehouse(result.id)
      setFeedback('Kho hàng đã được tạo.')
      router.refresh()
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Chưa thể tạo kho.')
    } finally {
      setPending(false)
    }
  }

  async function saveMovement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setFeedback('')
    try {
      const response = await fetch('/api/product-inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct,
          warehouseId: selectedWarehouse,
          destinationWarehouseId: movementType === 'transfer' ? destinationWarehouse : undefined,
          movementType,
          quantity: Number(quantity),
          referenceCode,
          note,
        }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể cập nhật tồn kho.')
      setQuantity('')
      setReferenceCode('')
      setNote('')
      setFeedback(movementType === 'transfer' ? 'Đã ghi nhận điều chuyển kho.' : 'Biến động kho đã được ghi nhận.')
      router.refresh()
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Chưa thể cập nhật tồn kho.')
    } finally {
      setPending(false)
    }
  }

  async function importCsv(file?: File) {
    if (!file || !selectedWarehouse) return
    setPending(true)
    setFeedback('')
    try {
      if (file.size > 1_000_000) throw new Error('Tệp CSV vượt quá giới hạn 1 MB.')
      const rows = parseCsv(await file.text())
      if (rows.length < 2) throw new Error('Tệp CSV chưa có dòng hàng hóa để nhập.')
      if (rows.length > 1001) throw new Error('Mỗi lần chỉ có thể nhập tối đa 1.000 dòng hàng.')
      const headers = rows[0].map((header) => header.trim().toLocaleLowerCase('vi'))
      const skuColumn = headers.indexOf('sku')
      const barcodeColumn = headers.indexOf('barcode')
      const nameColumn = headers.indexOf('name')
      const quantityColumn = headers.indexOf('quantity')
      if (quantityColumn < 0 || (skuColumn < 0 && barcodeColumn < 0 && nameColumn < 0)) {
        throw new Error('CSV cần có cột quantity và ít nhất một cột sku, barcode hoặc name.')
      }

      let imported = 0
      const errors: string[] = []
      for (const row of rows.slice(1)) {
        const identifier = [skuColumn, barcodeColumn, nameColumn].filter((column) => column >= 0).map((column) => row[column]?.trim().toLocaleLowerCase('vi')).find(Boolean)
        const product = products.find((item) => [item.sku, item.barcode, item.name].some((value) => value?.trim().toLocaleLowerCase('vi') === identifier))
        const amount = Number((row[quantityColumn] ?? '').trim().replace(',', '.'))
        if (!product || !Number.isInteger(amount) || amount < 1 || amount > 100_000) {
          errors.push(`Dòng ${rows.indexOf(row) + 1}: mã hàng hoặc số lượng không hợp lệ`)
          continue
        }
        const response = await fetch('/api/product-inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id, warehouseId: selectedWarehouse, movementType: 'stock_in', quantity: amount, note: `Nhập từ tệp ${file.name}` }),
        })
        if (response.ok) imported += 1
        else {
          const result = await response.json().catch(() => null)
          errors.push(`${product.sku ?? product.name}: ${result?.error ?? 'không thể nhập'}`)
        }
      }
      setFeedback(errors.length ? `Đã nhập ${imported} dòng. ${errors.slice(0, 3).join('; ')}` : `Đã nhập ${imported} dòng hàng từ CSV.`)
      if (imported) router.refresh()
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Không thể đọc tệp CSV.')
    } finally {
      setPending(false)
    }
  }

  const csvUrl = selectedWarehouse ? `/api/product-inventory?warehouseId=${encodeURIComponent(selectedWarehouse)}` : ''

  return (
    <section className="workspace-panel" aria-labelledby="product-warehouse-title">
      <div className="panel-heading">
        <div><p className="eyebrow">TỒN KHO SẢN PHẨM</p><h2 id="product-warehouse-title">Quản lý kho</h2><p className="panel-description">Tạo nhiều kho, nhập/xuất/chuyển hàng và trao đổi bảng tồn kho ở định dạng CSV có thể mở bằng Excel.</p></div>
        <span className="result-count">{warehouses.length} kho · {products.length} sản phẩm</span>
      </div>
      {feedback ? <p className="notice" role="status">{feedback}</p> : null}
      <div className="warehouse-management-grid">
        <section className="admin-card">
          <div className="admin-card-heading"><div><h3>Kho hàng</h3><p>Kho chính được dùng làm kho mặc định.</p></div></div>
          <div className="warehouse-list">{warehouses.map((warehouse) => <article className="warehouse-row" key={warehouse.id}><div><strong>{warehouse.name}</strong><span>{warehouse.address || 'Chưa thêm địa chỉ'}</span></div>{warehouse.isDefault ? <span className="status-pill status-completed">Kho chính</span> : null}</article>)}</div>
          <form className="form-stack warehouse-create-form" onSubmit={saveWarehouse}>
            <h4>Thêm kho mới</h4>
            <label className="field"><span>Tên kho</span><input value={warehouseName} onChange={(event) => setWarehouseName(event.target.value)} minLength={2} maxLength={100} required placeholder="Ví dụ: Kho Hà Nội" /></label>
            <label className="field"><span>Địa chỉ</span><input value={warehouseAddress} onChange={(event) => setWarehouseAddress(event.target.value)} maxLength={240} placeholder="Địa chỉ kho (không bắt buộc)" /></label>
            <button className="button button-outline" type="submit" disabled={pending}><Plus aria-hidden="true" /> Tạo kho</button>
          </form>
        </section>

        <section className="admin-card">
          <div className="admin-card-heading"><div><h3>Nhập, xuất hoặc điều chuyển</h3><p>Số lượng được kiểm tra ở máy chủ trước khi ghi nhận.</p></div></div>
          {products.length && warehouses.length ? <form className="form-stack" onSubmit={saveMovement}>
            <label className="field"><span>Sản phẩm</span><select value={selectedProduct} onChange={(event) => setSelectedProduct(event.target.value)}>{products.map((product) => <option key={product.id} value={product.id}>{product.sku ? `${product.sku} · ` : ''}{product.name}</option>)}</select></label>
            <label className="field"><span>Kho thao tác</span><select value={selectedWarehouse} onChange={(event) => { setSelectedWarehouse(event.target.value); setDestinationWarehouse(warehouses.find((warehouse) => warehouse.id !== event.target.value)?.id ?? '') }}>{warehouses.map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}{warehouse.isDefault ? ' · Kho chính' : ''}</option>)}</select></label>
            <label className="field"><span>Loại thao tác</span><select value={movementType} onChange={(event) => setMovementType(event.target.value as typeof movementType)}><option value="stock_in">Nhập hàng</option><option value="stock_out">Xuất hàng</option><option value="transfer">Chuyển kho</option></select></label>
            {movementType === 'transfer' ? <label className="field"><span>Kho nhận</span><select value={destinationWarehouse} onChange={(event) => setDestinationWarehouse(event.target.value)}>{warehouses.filter((warehouse) => warehouse.id !== selectedWarehouse).map((warehouse) => <option key={warehouse.id} value={warehouse.id}>{warehouse.name}</option>)}</select></label> : null}
            <label className="field"><span>Số lượng</span><input type="number" min="1" max="100000" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} required /></label>
            <label className="field"><span>Mã tham chiếu</span><input value={referenceCode} onChange={(event) => setReferenceCode(event.target.value)} maxLength={80} placeholder="Mã phiếu / đơn hàng" /></label>
            <label className="field"><span>Ghi chú</span><input value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} placeholder="Ghi chú nội bộ" /></label>
            <button className="button button-primary" type="submit" disabled={pending || !selectedWarehouse || !selectedProduct || (movementType === 'transfer' && !destinationWarehouse)}>{movementType === 'stock_in' ? <ArrowDownToLine aria-hidden="true" /> : movementType === 'stock_out' ? <ArrowUpFromLine aria-hidden="true" /> : <ArrowLeftRight aria-hidden="true" />}{pending ? 'Đang lưu…' : movementType === 'stock_in' ? 'Ghi phiếu nhập' : movementType === 'stock_out' ? 'Ghi phiếu xuất' : 'Xác nhận chuyển kho'}</button>
          </form> : <div className="empty-state compact-empty"><h3>Thêm sản phẩm và kho trước</h3><p>Để ghi nhận tồn kho, hãy tạo sản phẩm và ít nhất một kho hàng.</p></div>}
        </section>
      </div>

      <div className="warehouse-transfer-tools">
        <div><h3>Trao đổi bảng tồn kho</h3><p>Tải CSV từ kho xuất, sau đó chọn kho nhận và tải cùng tệp lên. Mỗi dòng nhập được ghi như một phiếu nhập kho.</p></div>
        <a className={`button button-outline${!csvUrl ? ' is-disabled' : ''}`} href={csvUrl || undefined} aria-disabled={!csvUrl}><ArrowDownToLine aria-hidden="true" /> Tải CSV kho hiện tại</a>
        <label className="button button-outline warehouse-import-button"><Upload aria-hidden="true" /> Nhập CSV vào kho đã chọn<input type="file" accept=".csv,text/csv" disabled={pending || !selectedWarehouse} onChange={(event) => { void importCsv(event.target.files?.[0]); event.currentTarget.value = '' }} /></label>
      </div>

      <section className="inventory-history" aria-labelledby="product-stock-history-title">
        <div className="ledger-heading"><h3 id="product-stock-history-title">Lịch sử biến động sản phẩm</h3><span>{movements.length} lần gần nhất</span></div>
        {movements.length ? <div className="ledger-list">{movements.slice(0, 30).map((movement) => <article className="ledger-row" key={movement.id}><div><strong>{movement.productName}{movement.sku ? ` · ${movement.sku}` : ''}</strong><span>{movement.warehouseName} · {new Date(movement.occurredAt).toLocaleString('vi-VN')} · {movement.note || movement.referenceCode || '—'}</span></div><strong>{movement.movementType === 'stock_out' ? '−' : '+'}{movement.quantity}</strong></article>)}</div> : <div className="empty-state compact-empty"><h3>Chưa có biến động kho</h3><p>Các phiếu nhập, xuất và chuyển kho sẽ được lưu tại đây.</p></div>}
      </section>
    </section>
  )
}
