'use client'

import { useState, type FormEvent } from 'react'
import { ArrowUp, Bot, Maximize2, Minimize2, PenSquare, Sparkles, X } from 'lucide-react'

type ChatMessage = { role: 'user' | 'assistant'; content: string }

const prompts = [
  'Tôi cần làm gì để bắt đầu bán hàng?',
  'Những đơn hàng nào cần tôi xử lý?',
  'Những mặt hàng nào cần bổ sung tồn kho?',
  'Giúp tôi đọc nhanh tình hình thu chi gần đây.',
]

export function SellerAssistant({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)

  async function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = question.trim()
    if (!content || pending) return
    const nextMessages: ChatMessage[] = [...messages, { role: 'user' as const, content }].slice(-12)
    setMessages(nextMessages)
    setQuestion('')
    setError('')
    setPending(true)
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Trợ lý chưa thể trả lời lúc này.')
      if (typeof result.answer !== 'string' || !result.answer.trim()) throw new Error('Trợ lý chưa có câu trả lời. Vui lòng thử lại.')
      setMessages([...nextMessages, { role: 'assistant' as const, content: result.answer }].slice(-12))
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Kết nối AI chưa sẵn sàng. Vui lòng thử lại.')
      setQuestion(content)
      setMessages(messages)
    } finally {
      setPending(false)
    }
  }

  if (!open) return (
    <button className="assistant-dock" type="button" onClick={() => onOpenChange(true)} aria-label="Mở trợ lý AI">
      <span className="assistant-dock-icon"><Sparkles aria-hidden="true" /></span>
      <span>Làm việc cùng trợ lý AI</span>
      <span className="assistant-dock-action">Hỏi ngay <ArrowUp aria-hidden="true" /></span>
    </button>
  )

  return (
    <aside className={`assistant-panel${expanded ? ' is-expanded' : ''}`} aria-labelledby="assistant-title">
      <header className="assistant-panel-header">
        <div><span className="assistant-dock-icon"><Sparkles aria-hidden="true" /></span><div><h2 id="assistant-title">Trợ lý cửa hàng</h2><p>Đồng hành cùng bạn mỗi ngày</p></div></div>
        <div className="assistant-panel-actions">
          <button type="button" aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới" onClick={() => { setMessages([]); setQuestion(''); setError('') }} disabled={pending}><PenSquare /></button>
          <button type="button" aria-label={expanded ? 'Thu nhỏ trợ lý' : 'Mở rộng trợ lý'} title={expanded ? 'Thu nhỏ' : 'Mở rộng'} onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize2 /> : <Maximize2 />}</button>
          <button type="button" aria-label="Đóng trợ lý" title="Đóng" onClick={() => onOpenChange(false)}><X /></button>
        </div>
      </header>
      <div className="assistant-panel-body">
        {messages.length ? (
          <div className="assistant-thread" aria-live="polite" aria-relevant="additions text">
            {messages.map((message, index) => <article className={`assistant-bubble assistant-bubble-${message.role}`} key={`${index}-${message.role}`}>{message.content}</article>)}
            {pending ? <p className="assistant-thinking" role="status">Trợ lý đang suy nghĩ…</p> : null}
          </div>
        ) : (
          <div className="assistant-panel-welcome">
            <span className="assistant-welcome-symbol"><Bot aria-hidden="true" /></span>
            <h3>Chúng ta bắt đầu từ đâu?</h3>
            <p>Hỏi tôi về sản phẩm, đơn hàng, tồn kho hoặc tình hình kinh doanh của bạn.</p>
            <div className="assistant-suggestions">{prompts.map((prompt) => <button type="button" key={prompt} onClick={() => setQuestion(prompt)}>{prompt}</button>)}</div>
          </div>
        )}
      </div>
      <div className="assistant-panel-bottom">
        {error ? <p className="assistant-panel-error" role="alert">{error}</p> : null}
        <form className="assistant-panel-composer" onSubmit={submitQuestion}>
          <label className="sr-only" htmlFor="assistant-question">Câu hỏi cho trợ lý</label>
          <textarea id="assistant-question" value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); event.currentTarget.form?.requestSubmit() } }} placeholder="Làm việc cùng trợ lý AI" maxLength={1200} rows={2} required />
          <div className="assistant-composer-footer"><span><Sparkles aria-hidden="true" /> Trợ lý AI</span><button type="submit" disabled={pending || !question.trim()} aria-label="Gửi câu hỏi"><ArrowUp aria-hidden="true" /></button></div>
        </form>
        <p className="assistant-panel-disclaimer">AI có thể mắc lỗi. Vui lòng kiểm tra thông tin quan trọng.</p>
      </div>
    </aside>
  )
}
