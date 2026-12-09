'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { productMetafieldsSchema, type ProductMetafield } from '@/lib/product-metafields'

export function ProductMetafieldEditor({ product, onClose }: {
  product: { id: string; name: string; metafields: ProductMetafield[] }
  onClose: () => void
}) {
  const router = useRouter()
  const [fields, setFields] = useState<ProductMetafield[]>(product.metafields)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function updateField(index: number, key: keyof ProductMetafield, value: string) {
    setMessage('')
    setFields((current) => current.map((field, i) => i === index ? { ...field, [key]: value } : field))
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    const parsed = productMetafieldsSchema.safeParse(fields)
    if (!parsed.success) {
      setError('Điền đầy đủ tên và giá trị; tên trường không được trùng nhau.')
      return
    }
    setPending(true)
    try {
      const response = await fetch(`/api/products/${encodeURIComponent(product.id)}/metafields`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metafields: parsed.data }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Chưa thể lưu thông tin.')
      setFields(result.metafields)
      setMessage('Đã lưu thông tin bổ sung.')
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Chưa thể lưu thông tin.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="product-editor form-stack" onSubmit={save} aria-labelledby="metafields-title">
      <div className="product-form-topline">
        <div className="editor-heading"><h3 id="metafields-title">Thông tin bổ sung · {product.name}</h3><p>Lưu tối đa 20 trường văn bản, ví dụ chất liệu hoặc hướng dẫn bảo quản. Chỉ người bán xem được; thông tin này chưa hiển thị trên gian hàng.</p></div>
        <button className="button button-outline" type="button" onClick={onClose} disabled={pending}>Đóng</button>
      </div>
      {fields.length === 0 ? <p>Chưa có thông tin bổ sung cho sản phẩm này.</p> : null}
      {fields.map((field, index) => (
        <fieldset className="editor-grid" key={index} disabled={pending}>
          <legend>Trường {index + 1}</legend>
          <div className="field"><label htmlFor={`metafield-name-${index}`}>Tên trường</label><input id={`metafield-name-${index}`} value={field.name} maxLength={80} onChange={(event) => updateField(index, 'name', event.target.value)} placeholder="Ví dụ: Chất liệu" required /></div>
          <div className="field"><label htmlFor={`metafield-value-${index}`}>Giá trị</label><input id={`metafield-value-${index}`} value={field.value} maxLength={500} onChange={(event) => updateField(index, 'value', event.target.value)} placeholder="Ví dụ: Gốm thủ công" required /></div>
          <button className="button button-quiet" type="button" onClick={() => { setFields((current) => current.filter((_, i) => i !== index)); setMessage('') }}>Xóa trường {index + 1}</button>
        </fieldset>
      ))}
      {error ? <p role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}
      <div className="panel-heading-actions">
        <button className="button button-outline" type="button" disabled={pending || fields.length >= 20} onClick={() => { setFields((current) => [...current, { name: '', value: '' }]); setMessage('') }}>Thêm trường</button>
        <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu thông tin bổ sung'}</button>
      </div>
    </form>
  )
}
