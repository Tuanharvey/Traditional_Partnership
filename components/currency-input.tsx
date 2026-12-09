'use client'

import { NumericFormat } from 'react-number-format'

type QuickAmount = { label: string; value: number }

type CurrencyInputProps = {
  id: string
  value: string
  onChange: (value: string) => void
  name?: string
  placeholder?: string
  required?: boolean
  maxAmount?: number
  quickAmounts?: QuickAmount[]
  ariaDescribedBy?: string
}

export const standardQuickAmounts: QuickAmount[] = [
  { label: '+100K', value: 100_000 },
  { label: '+500K', value: 500_000 },
  { label: '+1Tr', value: 1_000_000 },
]

export function CurrencyInput({
  id,
  value,
  onChange,
  name,
  placeholder = '0',
  required = false,
  maxAmount = 100_000_000,
  quickAmounts = standardQuickAmounts,
  ariaDescribedBy,
}: CurrencyInputProps) {
  function adjustAmount(amount: number, direction: 1 | -1) {
    const current = Number(value || 0)
    onChange(String(Math.max(0, Math.min(maxAmount, current + amount * direction))))
  }

  return (
    <div className="currency-field">
      <NumericFormat
        id={id}
        className="currency-input"
        value={value}
        valueIsNumericString
        thousandSeparator="."
        decimalSeparator=","
        decimalScale={0}
        suffix=" ₫"
        allowNegative={false}
        allowLeadingZeros={false}
        inputMode="numeric"
        aria-describedby={ariaDescribedBy}
        placeholder={placeholder}
        required={required}
        isAllowed={({ floatValue }) => floatValue === undefined || floatValue <= maxAmount}
        onValueChange={(values, sourceInfo) => {
          if (sourceInfo.source === 'event') onChange(values.value)
        }}
      />
      {name ? <input type="hidden" name={name} value={value} /> : null}
      {quickAmounts.length ? (
        <div className="amount-shortcuts" role="group" aria-label="Điều chỉnh nhanh số tiền">
          {quickAmounts.map((amount) => {
            const label = amount.label.replace(/^\+/, '')
            return (
              <span className="amount-shortcut-pair" key={amount.label}>
                <button className="amount-chip amount-chip-minus" type="button" onClick={() => adjustAmount(amount.value, -1)} aria-label={`Trừ ${label}`}>
                  −{label}
                </button>
                <button className="amount-chip amount-chip-plus" type="button" onClick={() => adjustAmount(amount.value, 1)} aria-label={`Cộng ${label}`}>
                  +{label}
                </button>
              </span>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
