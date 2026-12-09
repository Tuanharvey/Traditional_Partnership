'use client'

import { useEffect, useRef } from 'react'
import { LoaderCircle, Sparkles, X } from 'lucide-react'

type ProductContentAssistantProps = {
  open: boolean
  kind: 'name' | 'description'
  loading: boolean
  error: string
  suggestions: string[]
  brief: string
  selectedSuggestion: string
  onBriefChange: (brief: string) => void
  onSelect: (suggestion: string) => void
  onEdit: (suggestion: string) => void
  onRegenerate: () => void
  onClose: () => void
  onApply: () => void
}

export function ProductContentAssistant({
  open,
  kind,
  loading,
  error,
  suggestions,
  brief,
  selectedSuggestion,
  onBriefChange,
  onSelect,
  onEdit,
  onRegenerate,
  onClose,
  onApply,
}: ProductContentAssistantProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const title = kind === 'name' ? 'Gợi ý tên sản phẩm' : 'Gợi ý mô tả sản phẩm'

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="product-ai-dialog"
      aria-labelledby="product-ai-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <header className="product-ai-heading">
        <span className="product-ai-icon"><Sparkles aria-hidden="true" /></span>
        <div><p className="eyebrow">TRỢ LÝ NỘI DUNG</p><h2 id="product-ai-title">{title}</h2></div>
        <button className="image-dialog-close" type="button" aria-label="Đóng gợi ý AI" onClick={onClose}><X aria-hidden="true" /></button>
      </header>
      <p className="product-ai-intro">Nhập ý tưởng, chất liệu hoặc điểm nổi bật. Chọn một gợi ý rồi chỉnh sửa trực tiếp trước khi áp dụng; nội dung chỉ được lưu khi bạn bấm dùng.</p>
      <label className="field product-ai-brief" htmlFor="product-ai-brief">Ý tưởng / thông tin sản phẩm<textarea id="product-ai-brief" value={brief} onChange={(event) => onBriefChange(event.target.value)} rows={3} maxLength={600} placeholder="Ví dụ: bình gốm men lam, dáng thủ công, lấy cảm hứng từ hoa sen…" /></label>
      {loading ? <div className="product-ai-loading" role="status"><LoaderCircle aria-hidden="true" /> Đang tạo gợi ý phù hợp với sản phẩm…</div> : null}
      {error ? <p className="action-error" role="alert">{error}</p> : null}
      {!loading && suggestions.length ? <>
        <div className="product-ai-options" role="group" aria-label="Các gợi ý từ AI">
          {suggestions.map((suggestion, index) => (
            <button
              className={`product-ai-option${selectedSuggestion === suggestion ? ' is-selected' : ''}`}
              key={`${index}-${suggestion.slice(0, 24)}`}
              type="button"
              aria-pressed={selectedSuggestion === suggestion}
              onClick={() => onSelect(suggestion)}
            >
              <span>Gợi ý {index + 1}</span><strong>{suggestion}</strong>
            </button>
          ))}
        </div>
        <label className="field product-ai-editor">
          <span>Chỉnh sửa nội dung đã chọn</span>
          <textarea value={selectedSuggestion} onChange={(event) => onEdit(event.target.value)} rows={kind === 'name' ? 2 : 7} maxLength={kind === 'name' ? 120 : 2000} />
          <small>{selectedSuggestion.length}/{kind === 'name' ? 120 : 2000} ký tự</small>
        </label>
      </> : null}
      {!loading && !error && !suggestions.length ? <div className="product-ai-empty"><Sparkles aria-hidden="true" /><p>Nhập một ý tưởng hoặc vài đặc điểm để tạo gợi ý.</p></div> : null}
      <footer className="product-ai-footer">
        <button className="button button-outline" type="button" onClick={onClose}>Đóng</button>
        <button className="button button-outline" type="button" onClick={onRegenerate} disabled={loading || brief.trim().length < 3}><Sparkles aria-hidden="true" /> {suggestions.length ? 'Gợi ý lại' : 'Tạo gợi ý'}</button>
        <button className="button button-primary" type="button" onClick={onApply} disabled={loading || !selectedSuggestion.trim()}>Dùng nội dung này</button>
      </footer>
    </dialog>
  )
}
