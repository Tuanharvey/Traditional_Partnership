'use client'

import { useState, type FormEvent } from 'react'

export function PhoneInput({ id, defaultValue }: { id: string; defaultValue?: string }) {
  const [invalid, setInvalid] = useState(false)

  function validate(event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const isInvalid = Boolean(input.value && !/^[0-9]{10}$/.test(input.value))
    input.setCustomValidity(isInvalid ? 'Số điện thoại phải có đúng 10 chữ số.' : '')
    setInvalid(isInvalid)
  }

  return <>
    <input id={id} name="contactPhone" type="tel" inputMode="numeric" autoComplete="tel" defaultValue={defaultValue} pattern="[0-9]{10}" aria-describedby={`${id}-hint`} aria-invalid={invalid} onInput={validate} onInvalid={validate} />
    <small id={`${id}-hint`} className={invalid ? 'settings-upload-error' : 'settings-field-note'} aria-live="polite">{invalid ? 'Số điện thoại phải có đúng 10 chữ số.' : 'Nếu cung cấp, hãy nhập đúng 10 chữ số, không có khoảng trắng hoặc ký tự khác.'}</small>
  </>
}
