'use client'

import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type FinanceEntry = { entryType: string; amount: number; entryDate: string }
type ChartRange = 'day' | 'week' | 'month'
type ChartPoint = { key: string; label: string; income: number; expense: number }

const money = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
const chartColors = { income: '#0abf93', expense: '#758d83' }
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const dayLabel = (date: Date) => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`

function startOfWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

export function SalesChart({ entries }: { entries: FinanceEntry[] }) {
  const [range, setRange] = useState<ChartRange>('day')
  const data = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    let points: ChartPoint[]
    let keyForEntry: (entry: FinanceEntry) => string

    if (range === 'day') {
      points = Array.from({ length: 14 }, (_, index) => {
        const date = new Date(today)
        date.setDate(today.getDate() - (13 - index))
        const key = dateKey(date)
        return { key, label: dayLabel(date), income: 0, expense: 0 }
      })
      keyForEntry = (entry) => entry.entryDate
    } else if (range === 'week') {
      points = Array.from({ length: 12 }, (_, index) => {
        const date = startOfWeek(today)
        date.setDate(date.getDate() - (11 - index) * 7)
        const key = dateKey(date)
        return { key, label: dayLabel(date), income: 0, expense: 0 }
      })
      keyForEntry = (entry) => dateKey(startOfWeek(new Date(`${entry.entryDate}T12:00:00`)))
    } else {
      points = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(today.getFullYear(), today.getMonth() - (11 - index), 1)
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        return { key, label: `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getFullYear()).slice(-2)}`, income: 0, expense: 0 }
      })
      keyForEntry = (entry) => entry.entryDate.slice(0, 7)
    }

    const byDate = new Map(points.map((point) => [point.key, point]))
    entries.forEach((entry) => {
      const point = byDate.get(keyForEntry(entry))
      if (!point) return
      if (entry.entryType === 'income') point.income += entry.amount
      if (entry.entryType === 'expense') point.expense += entry.amount
    })
    return points
  }, [entries, range])

  const rangeLabels: Record<ChartRange, string> = { day: 'Theo ngày', week: 'Theo tuần', month: 'Theo tháng' }
  const ariaLabel = range === 'day' ? '14 ngày gần nhất' : range === 'week' ? '12 tuần gần nhất' : '12 tháng gần nhất'

  return (
    <div className="sales-chart-wrap">
      <div className="sales-chart-toolbar">
        <div className="sales-chart-legend"><span><i className="legend-income" />Doanh thu</span><span><i className="legend-expense" />Chi phí</span></div>
        <label className="sales-chart-range"><span className="sr-only">Chọn khoảng thời gian biểu đồ</span><select value={range} onChange={(event) => setRange(event.target.value as ChartRange)}>{Object.entries(rangeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      <div className="sales-chart" role="img" aria-label={`Biểu đồ doanh thu và chi phí ${ariaLabel}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={7}>
            <CartesianGrid vertical={false} stroke="#e2ebe7" strokeDasharray="3 4" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#687871', fontSize: 10 }} tickMargin={12} minTickGap={8} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#87968f', fontSize: 10 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
            <Tooltip
              cursor={{ fill: '#eff8f4' }}
              formatter={(value) => [`${money.format(Number(value))} ₫`]}
              labelFormatter={(label) => String(label)}
              contentStyle={{ border: '1px solid #dfe9e4', borderRadius: 10, boxShadow: '0 8px 24px rgba(16,24,40,.1)' }}
            />
            <Bar dataKey="income" name="Doanh thu" fill={chartColors.income} radius={[4, 4, 0, 0]} maxBarSize={20} />
            <Bar dataKey="expense" name="Chi phí" fill={chartColors.expense} radius={[4, 4, 0, 0]} maxBarSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
