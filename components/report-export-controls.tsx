'use client'

export function ReportExportControls({
  from,
  to,
  onFromChange,
  onToChange,
  onExport,
  disabled,
  title,
}: {
  from: string
  to: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
  onExport: () => void
  disabled: boolean
  title: string
}) {
  return (
    <div className="report-export-controls">
      <div className="field">
        <label htmlFor="report-export-from">Từ ngày</label>
        <input id="report-export-from" type="date" value={from} onChange={(event) => onFromChange(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="report-export-to">Đến ngày</label>
        <input id="report-export-to" type="date" value={to} onChange={(event) => onToChange(event.target.value)} />
      </div>
      <button className="button button-outline" type="button" onClick={onExport} disabled={disabled}>{title}</button>
    </div>
  )
}
