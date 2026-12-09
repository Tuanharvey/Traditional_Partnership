'use client'

import { Check, X } from 'lucide-react'
import { useEffect, useRef } from 'react'

export function ActionError({ message }: { message: string }) {
  if (!message) return null
  return <p className="action-error" role="alert">{message}</p>
}

export function SuccessScreen({ message, onClose }: { message: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (message && !dialog.open) dialog.showModal()
    if (!message && dialog.open) dialog.close()
  }, [message])

  return (
    <dialog ref={dialogRef} className="success-screen" aria-labelledby="success-screen-title" onClose={onClose}>
      <button className="success-screen-close" type="button" onClick={() => dialogRef.current?.close()} aria-label="Đóng thông báo thành công"><X aria-hidden="true" /></button>
      <div className="success-screen-content">
        <span className="success-screen-icon" aria-hidden="true"><Check /></span>
        <p className="eyebrow">HOÀN TẤT</p>
        <h2 id="success-screen-title">Thao tác thành công</h2>
        <p>{message}</p>
        <button className="button button-primary" type="button" onClick={() => dialogRef.current?.close()}>Tiếp tục</button>
      </div>
    </dialog>
  )
}
