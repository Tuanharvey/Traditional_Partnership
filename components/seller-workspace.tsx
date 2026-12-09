'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, CircleHelp, Package, Plus, Search, Sparkles, Truck } from 'lucide-react'
import { CurrencyInput } from '@/components/currency-input'
import { PrintableInvoice } from '@/components/printable-invoice'
import { PrintableFinanceSlip } from '@/components/printable-finance-slip'
import { SellerOverview } from '@/components/seller-overview'
import { SellerAnalytics } from '@/components/seller-analytics'
import { SellerPrintTemplates } from '@/components/seller-print-templates'
import { ProductImageManager, type ProductImageFile } from '@/components/product-image-manager'
import { ProductContentAssistant } from '@/components/product-content-assistant'
import { SalesChart } from '@/components/sales-chart'
import { SellerAdminSidebar, type SellerSection } from '@/components/seller-admin-sidebar'
import { SellerPos } from '@/components/seller-pos'
import { ProductWarehouseManager } from '@/components/product-warehouse-manager'
import { ProductMetafieldEditor } from '@/components/product-metafield-editor'
import type { ProductMetafield } from '@/lib/product-metafields'
import { SignOutButton } from '@/components/sign-out-button'
import { SellerUserGuide } from '@/components/seller-user-guide'
import { SellerAssistant } from '@/components/seller-assistant'
import { ActionError, SuccessScreen } from '@/components/seller-feedback'
import { ReportExportControls } from '@/components/report-export-controls'
import { PrintableInventorySlip } from '@/components/printable-inventory-slip'
import { PrintableSkuLabel } from '@/components/printable-sku-label'
import { SellerGeneralSettings } from '@/components/seller-general-settings'
import { getSellerSettings, type SellerSettings } from '@/lib/seller-settings'
import { shippingMethodLabels, type OrderDeliveryInfo } from '@/lib/shipping'

type SellerProduct = {
  id: string
  name: string
  description: string
  category: string
  price: number
  materialCost: number
  laborCost: number
  stockQuantity: number
  sku: string | null
  barcode: string | null
  unit: string
  compareAtPrice: number | null
  taxRate: number
  taxIncluded: boolean
  stockByWarehouse: { warehouseId: string; warehouseName: string; isDefault: boolean; quantity: number }[]
  imageUrls: string[]
  metafields: ProductMetafield[]
  status: string
}

type SellerOrderItem = {
  productName: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

type SellerOrder = {
  id: string
  buyerName: string
  buyerEmail: string
  buyerPhone: string
  note: string
  totalAmount: number
  status: string
  deliveryInfo?: OrderDeliveryInfo
  createdAt: Date
  items: SellerOrderItem[]
}

type FinancialEntry = {
  id: string
  entryType: string
  category: string
  description: string
  amount: number
  paymentMethod: string
  entryDate: string
}

type InventoryItem = {
  id: string
  name: string
  unit: string
  quantity: number
  unitCost: number
  reorderLevel: number
}

type InventoryMovement = {
  id: string
  itemName: string
  unit: string
  movementType: string
  quantity: number
  unitCost: number
  note: string
  occurredAt: Date
}

type SellerWarehouse = { id: string; name: string; address: string; isDefault: boolean }
type SellerCustomer = {
  id: string
  name: string
  phone: string
  email: string
  address: string
  note: string
  orderCount: number
  totalSpent: number
  tier: string
}
type ProductStockMovement = {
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

type SellerWorkspaceProps = {
  shop: { id?: string; shopName: string; bio: string; contactPhone: string | null; settings?: SellerSettings }
  products: SellerProduct[]
  orders: SellerOrder[]
  financialEntries: FinancialEntry[]
  inventoryItems: InventoryItem[]
  inventoryMovements: InventoryMovement[]
  warehouses: SellerWarehouse[]
  customers: SellerCustomer[]
  productInventoryMovements: ProductStockMovement[]
  reports: { weeklyIncome: number; weeklyExpenses: number; monthlyIncome: number; monthlyExpenses: number }
}

const categoryLabels: Record<string, string> = {
  ceramics: 'Gốm sứ',
  textiles: 'Dệt may',
  bamboo: 'Mây tre',
  lacquer: 'Sơn mài',
  other: 'Khác',
}

const financeCategoryLabels: Record<string, string> = {
  sales: 'Doanh thu',
  materials: 'Nguyên vật liệu',
  labor: 'Nhân công',
  packaging: 'Bao bì',
  operating: 'Vận hành xưởng',
  other: 'Khác',
}

const statusLabels: Record<string, string> = {
  draft: 'Bản nháp',
  published: 'Đang đăng bán',
  archived: 'Đã lưu trữ',
  new: 'Mới nhận',
  accepted: 'Đã xác nhận',
  completed: 'Hoàn tất',
  cancelled: 'Đã hủy',
}

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })

type SellerShippingPanelProps = {
  orders: SellerOrder[]
  searchQuery: string
  onNavigate: (section: SellerSection) => void
  onUpdateStatus: (orderId: string, status: string) => void
  onPrint: (order: SellerOrder) => void
}

function SellerShippingPanel({ orders, searchQuery, onNavigate, onUpdateStatus, onPrint }: SellerShippingPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'accepted' | 'completed'>('all')
  const activeOrders = orders.filter((order) => order.status !== 'cancelled')
  const counts = {
    new: activeOrders.filter((order) => order.status === 'new').length,
    accepted: activeOrders.filter((order) => order.status === 'accepted').length,
    completed: activeOrders.filter((order) => order.status === 'completed').length,
  }
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase('vi')
  const visibleOrders = activeOrders.filter((order) => {
    const searchableText = [
      order.id,
      order.buyerName,
      order.buyerPhone,
      order.deliveryInfo?.address,
      order.deliveryInfo?.carrier,
      order.deliveryInfo?.method ? shippingMethodLabels[order.deliveryInfo.method] : '',
    ].filter(Boolean).join(' ').toLocaleLowerCase('vi')
    return (statusFilter === 'all' || order.status === statusFilter) && searchableText.includes(normalizedSearch)
  })
  const filters = [
    { value: 'all' as const, label: 'Tất cả', count: activeOrders.length },
    { value: 'new' as const, label: 'Chờ xác nhận', count: counts.new },
    { value: 'accepted' as const, label: 'Đang xử lý', count: counts.accepted },
    { value: 'completed' as const, label: 'Hoàn tất', count: counts.completed },
  ]

  return (
    <section className="workspace-panel shipping-panel" aria-labelledby="shipping-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">THEO DÕI GIAO NHẬN</p>
          <h2 id="shipping-title">Vận chuyển</h2>
          <p className="panel-description">Quản lý các bước giao hàng và xem phương thức đã chọn. Kết nối hãng vận chuyển sẽ được bổ sung sau.</p>
        </div>
        <div className="panel-heading-actions">
          <span className="result-count">{activeOrders.length} đơn đang theo dõi</span>
          <button className="button button-outline" type="button" onClick={() => onNavigate('orders')}>Mở đơn hàng</button>
        </div>
      </div>
      <div className="shipping-status-grid" role="group" aria-label="Lọc đơn theo trạng thái">
        {filters.map((filter) => (
          <button className={`shipping-status-filter${statusFilter === filter.value ? ' is-active' : ''}`} type="button" key={filter.value} aria-pressed={statusFilter === filter.value} onClick={() => setStatusFilter(filter.value)}>
            <span>{filter.label}</span>
            <strong>{filter.count}</strong>
          </button>
        ))}
      </div>
      {visibleOrders.length ? (
        <div className="shipping-queue-list">
          {visibleOrders.map((order) => (
            <article className="shipping-queue-card" key={order.id}>
              <div className="shipping-queue-head">
                <div>
                  <span className={`status-pill status-${order.status}`}>{statusLabels[order.status] ?? order.status}</span>
                  <h3>{order.buyerName}</h3>
                  <span>#{order.id.slice(0, 8).toUpperCase()} · {order.buyerPhone}</span>
                </div>
                <strong>{money.format(order.totalAmount)}</strong>
              </div>
              <div className="shipping-queue-details">
                <div><span>Phương thức</span><strong>{order.deliveryInfo?.method ? shippingMethodLabels[order.deliveryInfo.method] : 'Chưa chọn phương thức'}</strong></div>
                <div><span>Đơn vị vận chuyển</span><strong>{order.deliveryInfo?.carrier || 'Chưa liên kết'}</strong></div>
              </div>
              {order.deliveryInfo?.address ? <p className="shipping-queue-address"><Truck aria-hidden="true" />{order.deliveryInfo.address}</p> : null}
              <p className="shipping-queue-items">{order.items.slice(0, 2).map((item) => `${item.productName} × ${item.quantity}`).join(' · ')}{order.items.length > 2 ? ` · +${order.items.length - 2} sản phẩm` : ''}</p>
              <div className="shipping-queue-footer">
                <span>Ngày tạo {new Date(order.createdAt).toLocaleDateString('vi-VN')}</span>
                <div>
                  <button className="button button-quiet" type="button" onClick={() => onPrint(order)}>In phiếu</button>
                  {order.status === 'new' ? <button className="button button-primary" type="button" onClick={() => onUpdateStatus(order.id, 'accepted')}>Xác nhận đơn</button> : null}
                  {order.status === 'accepted' ? <button className="button button-primary" type="button" onClick={() => onUpdateStatus(order.id, 'completed')}>Đánh dấu hoàn tất</button> : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state compact-empty">
          <h3>{activeOrders.length ? 'Không tìm thấy đơn phù hợp' : 'Chưa có đơn cần giao'}</h3>
          <p>{activeOrders.length ? 'Thử đổi trạng thái hoặc từ khóa tìm kiếm.' : 'Đơn tạo tại quầy hoặc từ gian hàng sẽ xuất hiện tại đây.'}</p>
          {!activeOrders.length ? <button className="button button-primary" type="button" onClick={() => onNavigate('pos')}>Tạo đơn tại quầy</button> : null}
        </div>
      )}
      <p className="shipping-accounting-note">Khi đánh dấu hoàn tất, doanh thu của đơn sẽ được ghi nhận trong sổ thu chi.</p>
    </section>
  )
}

function formatDateInput(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function SellerWorkspace({ shop, products, orders, financialEntries, inventoryItems, inventoryMovements, warehouses, customers, productInventoryMovements, reports }: SellerWorkspaceProps) {
  const router = useRouter()
  const [activeSection, setActiveSection] = useState<SellerSection>('overview')
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [isSectionLoading, setIsSectionLoading] = useState(false)
  const sectionLoadingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [printOrder, setPrintOrder] = useState<{ order: SellerOrder; variant: 'invoice' | 'pick-list' } | null>(null)
  const [printMovement, setPrintMovement] = useState<{ movement: InventoryMovement; unit: string } | null>(null)
  const [printFinanceEntry, setPrintFinanceEntry] = useState<FinancialEntry | null>(null)
  const [printSkuProduct, setPrintSkuProduct] = useState<SellerProduct | null>(null)
  const [taxAmount, setTaxAmount] = useState('')
  const [taxRate, setTaxRate] = useState('')
  const [reportFrom, setReportFrom] = useState(() => {
    const today = new Date()
    return formatDateInput(new Date(today.getFullYear(), today.getMonth(), 1))
  })
  const [reportTo, setReportTo] = useState(() => formatDateInput(new Date()))
  const [successMessage, setSuccessMessage] = useState('')
  const [imageFiles, setImageFiles] = useState<ProductImageFile[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('ceramics')
  const [isCreatingProduct, setIsCreatingProduct] = useState(false)
  const [metafieldProductId, setMetafieldProductId] = useState<string | null>(null)
  const [selectedProductCategory, setSelectedProductCategory] = useState('all')
  const [contentDialogOpen, setContentDialogOpen] = useState(false)
  const [contentKind, setContentKind] = useState<'name' | 'description'>('name')
  const [contentBrief, setContentBrief] = useState('')
  const [contentSuggestions, setContentSuggestions] = useState<string[]>([])
  const [selectedContentSuggestion, setSelectedContentSuggestion] = useState('')
  const [contentLoading, setContentLoading] = useState(false)
  const [contentError, setContentError] = useState('')
  const [materialCost, setMaterialCost] = useState('')
  const [laborCost, setLaborCost] = useState('')
  const [price, setPrice] = useState('')
  const [sku, setSku] = useState('')
  const [barcode, setBarcode] = useState('')
  const [unit, setUnit] = useState('cái')
  const [compareAtPrice, setCompareAtPrice] = useState('')
  const [productTaxRate, setProductTaxRate] = useState('0')
  const [pricingName, setPricingName] = useState('')
  const [pricingDescription, setPricingDescription] = useState('')
  const [pricingCategory, setPricingCategory] = useState('ceramics')
  const [pricingMaterial, setPricingMaterial] = useState('')
  const [pricingLabor, setPricingLabor] = useState('')
  const [recommendation, setRecommendation] = useState<null | {
    floorPrice: number
    targetPrice: number
    premiumPrice: number
    rationale: string
    marketNote: string
    market: { listingCount: number; acceptedOrders: number; acceptedUnits: number }
    confidence: string
    marketSummary: string
    demandSignals: string
    comparables: { title: string; priceText: string; note: string; sourceIndex: number }[]
    sources: { title: string; url: string; excerpt: string }[]
  }>(null)
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState('')
  const [movementQuantity, setMovementQuantity] = useState<Record<string, string>>({})
  const [movementUnitCost, setMovementUnitCost] = useState<Record<string, string>>({})
  const [movementNote, setMovementNote] = useState<Record<string, string>>({})
  const [entryAmount, setEntryAmount] = useState('')
  const [inventoryInitialUnitCost, setInventoryInitialUnitCost] = useState('0')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [customerNote, setCustomerNote] = useState('')

  function clearFeedback() {
    setNotice('')
  }

  function openProductContentAssistant(kind: 'name' | 'description') {
    setContentKind(kind)
    setContentBrief(kind === 'name' ? name : description)
    setContentSuggestions([])
    setSelectedContentSuggestion('')
    setContentError('')
    setContentDialogOpen(true)
  }

  async function generateProductContent() {
    if (contentBrief.trim().length < 3) {
      setContentError('Hãy nhập ít nhất vài đặc điểm hoặc ý tưởng về sản phẩm.')
      return
    }
    setContentLoading(true)
    setContentError('')
    try {
      const response = await fetch('/api/product-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: contentKind, brief: contentBrief, name, category }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể tạo gợi ý nội dung.')
      const suggestions = Array.isArray(result?.suggestions) ? result.suggestions.filter((value: unknown): value is string => typeof value === 'string') : []
      if (!suggestions.length) throw new Error('AI chưa trả về gợi ý có thể sử dụng. Hãy thử lại.')
      setContentSuggestions(suggestions)
      setSelectedContentSuggestion(suggestions[0])
    } catch (error) {
      setContentError(error instanceof Error ? error.message : 'Chưa thể tạo gợi ý nội dung.')
    } finally {
      setContentLoading(false)
    }
  }

  function applyProductContentSuggestion() {
    if (contentKind === 'name') setName(selectedContentSuggestion.trim())
    else setDescription(selectedContentSuggestion.trim())
    setContentDialogOpen(false)
  }

  function notifyError(message: string) {
    setSuccessMessage('')
    setNotice(message)
  }

  function notifySuccess(message: string) {
    setNotice('')
    setSuccessMessage(message)
  }

  useEffect(() => () => {
    if (sectionLoadingTimeout.current) clearTimeout(sectionLoadingTimeout.current)
  }, [])

  function selectSection(section: SellerSection) {
    if (section === 'assistant') {
      setAssistantOpen(true)
      return
    }
    clearFeedback()
    if (section === activeSection) return
    if (sectionLoadingTimeout.current) clearTimeout(sectionLoadingTimeout.current)
    setIsSectionLoading(true)
    setActiveSection(section)
    sectionLoadingTimeout.current = setTimeout(() => {
      setIsSectionLoading(false)
      sectionLoadingTimeout.current = null
    }, 900)
  }

  async function exportReport(kind: 'ledger' | 'tax') {
    clearFeedback()
    setPending(true)
    try {
      const params = new URLSearchParams({ kind, from: reportFrom, to: reportTo, rate: taxRate || '0' })
      const response = await fetch(`/api/reports/export?${params.toString()}`)
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.error ?? 'Chưa thể xuất bảng báo cáo.')
      }
      const file = await response.blob()
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `ganh-hang-rong-${kind}-${reportFrom}-${reportTo}.csv`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      notifySuccess('Bảng CSV đã được tải xuống và có thể mở bằng Excel.')
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể xuất bảng báo cáo.')
    } finally {
      setPending(false)
    }
  }

  const reportRangeValid = Boolean(reportFrom && reportTo && reportFrom <= reportTo)
  const newOrderCount = orders.filter((order) => order.status === 'new').length
  const customerRecords = customers
  const calculatedTax = (Number(taxAmount) || 0) * (Number(taxRate) || 0) / 100
  const taxTotal = (Number(taxAmount) || 0) + calculatedTax
  const lowStockCount = inventoryItems.filter((item) => item.reorderLevel > 0 && item.quantity <= item.reorderLevel).length

  async function handleProductSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    setPending(true)
    const form = event.currentTarget
    const uploadedImageUrls: string[] = []

    try {
      for (const { file } of imageFiles) {
        const data = new FormData()
        data.set('file', file)
        const upload = await fetch('/api/uploads', { method: 'POST', body: data })
        const uploaded = await upload.json().catch(() => null)
        if (!upload.ok || typeof uploaded?.url !== 'string') {
          throw new Error(`${file.name}: ${uploaded?.error ?? 'Không nhận được đường dẫn ảnh từ máy chủ.'}`)
        }
        uploadedImageUrls.push(uploaded.url)
      }

      const formData = new FormData(form)
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: formData.get('description'),
          category,
          price: Number(price),
          compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
          materialCost: Number(materialCost),
          laborCost: Number(laborCost),
          sku,
          barcode,
          unit,
          taxRate: Number(productTaxRate),
          taxIncluded: true,
          stockQuantity: Number(formData.get('stockQuantity')),
          imageUrls: uploadedImageUrls,
          status: formData.get('status'),
        }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Ảnh đã tải lên nhưng chưa thể lưu sản phẩm.')

      form.reset()
      setName('')
      setDescription('')
      setMaterialCost('')
      setLaborCost('')
      setPrice('')
      setSku('')
      setBarcode('')
      setUnit('cái')
      setCompareAtPrice('')
      setProductTaxRate('0')
      setImageFiles([])
      setIsCreatingProduct(false)
      notifySuccess('Sản phẩm đã được lưu vào gian hàng.')
      setActiveSection('products')
      router.refresh()
    } catch (error) {
      if (uploadedImageUrls.length) {
        await fetch('/api/uploads', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: uploadedImageUrls }),
        }).catch(() => undefined)
      }
      notifyError(error instanceof Error ? error.message : 'Đã xảy ra lỗi khi lưu sản phẩm. Vui lòng thử lại.')
    } finally {
      setPending(false)
    }
  }

  async function getPriceRecommendation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    setPending(true)
    setRecommendation(null)
    try {
      const response = await fetch('/api/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: pricingName,
          description: pricingDescription,
          category: pricingCategory,
          materialCost: Number(pricingMaterial),
          laborCost: Number(pricingLabor),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Chưa thể tạo gợi ý giá.')
      setRecommendation(result)
      notifySuccess('AI đã hoàn tất gợi ý giá và thông tin tham khảo thị trường.')
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.')
    } finally {
      setPending(false)
    }
  }

  async function getProductPriceRecommendation() {
    if (name.trim().length < 2 || !materialCost || !laborCost) {
      notifyError('Nhập tên sản phẩm và đủ chi phí vật liệu, nhân công để nhận gợi ý giá.')
      return
    }
    clearFeedback()
    setPricingName(name)
    setPricingDescription(description)
    setPricingCategory(category)
    setPricingMaterial(materialCost)
    setPricingLabor(laborCost)
    setPending(true)
    setRecommendation(null)
    try {
      const response = await fetch('/api/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, category, materialCost: Number(materialCost), laborCost: Number(laborCost) }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể tạo gợi ý giá.')
      setRecommendation(result)
      notifySuccess('Đã có gợi ý giá. Bạn có thể chọn mức giá để điền vào sản phẩm.')
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể tạo gợi ý giá.')
    } finally {
      setPending(false)
    }
  }

  async function handleCustomerSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    setPending(true)
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: customerName, phone: customerPhone, email: customerEmail, address: customerAddress, note: customerNote }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể lưu khách hàng.')
      setCustomerName('')
      setCustomerPhone('')
      setCustomerEmail('')
      setCustomerAddress('')
      setCustomerNote('')
      notifySuccess(result.updated ? 'Hồ sơ khách hàng đã được cập nhật.' : 'Khách hàng đã được thêm vào danh sách.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể lưu khách hàng.')
    } finally {
      setPending(false)
    }
  }

  async function updateProductStatus(productId: string, status: string) {
    clearFeedback()
    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể cập nhật trạng thái sản phẩm.')
      notifySuccess('Trạng thái sản phẩm đã được cập nhật.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể cập nhật sản phẩm.')
    }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    clearFeedback()
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? 'Chưa thể cập nhật trạng thái đơn hàng.')
      notifySuccess('Trạng thái đơn hàng đã được cập nhật.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể cập nhật đơn hàng.')
    }
  }

  async function createPosOrder(payload: { buyerName: string; buyerEmail: string; buyerPhone: string; items: { productId: string; quantity: number }[]; deliveryInfo: OrderDeliveryInfo }): Promise<boolean> {
    clearFeedback()
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, source: 'seller-manual', note: '' }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Chưa thể tạo đơn hàng.')
      notifySuccess('Đơn bán hàng tại quầy đã được tạo. Chưa có thanh toán nào được ghi nhận.')
      setActiveSection('orders')
      router.refresh()
      return true
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Chưa thể tạo đơn hàng.')
      return false
    }
  }

  function printInvoice(order: SellerOrder, variant: 'invoice' | 'pick-list' = 'invoice') {
    setPrintMovement(null)
    setPrintFinanceEntry(null)
    setPrintSkuProduct(null)
    setPrintOrder({ order, variant })
    window.setTimeout(() => window.print(), 80)
  }

  function printInventoryMovement(movement: InventoryMovement) {
    setPrintOrder(null)
    setPrintFinanceEntry(null)
    setPrintSkuProduct(null)
    setPrintMovement({ movement, unit: movement.unit })
    window.setTimeout(() => window.print(), 80)
  }

  function printFinanceVoucher(entry: FinancialEntry) {
    setPrintOrder(null)
    setPrintMovement(null)
    setPrintSkuProduct(null)
    setPrintFinanceEntry(entry)
    window.setTimeout(() => window.print(), 80)
  }

  function printProductSku(product: SellerProduct) {
    setPrintOrder(null)
    setPrintMovement(null)
    setPrintFinanceEntry(null)
    setPrintSkuProduct(product)
    window.setTimeout(() => window.print(), 80)
  }

  async function handleFinanceSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setPending(true)
    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      const response = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryType: formData.get('entryType'),
          category: formData.get('category'),
          description: formData.get('description'),
          amount: Number(formData.get('amount')),
          paymentMethod: formData.get('paymentMethod'),
          entryDate: formData.get('entryDate'),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Chưa thể lưu bút toán.')
      form.reset()
      setEntryAmount('')
      notifySuccess('Bút toán đã được ghi nhận vào sổ thu chi.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.')
    } finally {
      setPending(false)
    }
  }

  async function handleInventorySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    setPending(true)
    const form = event.currentTarget
    const formData = new FormData(form)
    try {
      const response = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.get('name'),
          unit: formData.get('unit'),
          quantity: Number(formData.get('quantity')),
          unitCost: Number(formData.get('unitCost')),
          reorderLevel: Number(formData.get('reorderLevel')),
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Chưa thể lưu vật tư.')
      form.reset()
      setInventoryInitialUnitCost('0')
      notifySuccess('Vật tư đã được thêm vào sổ kho.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.')
    } finally {
      setPending(false)
    }
  }

  async function recordInventoryMovement(itemId: string, movementType: 'stock_in' | 'stock_out') {
    setNotice('')
    setPending(true)
    try {
      const response = await fetch(`/api/inventory/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movementType,
          quantity: Number(movementQuantity[itemId]),
          unitCost: Number(movementUnitCost[itemId] ?? 0),
          note: movementNote[itemId] ?? '',
        }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error ?? 'Chưa thể cập nhật tồn kho.')
      notifySuccess(movementType === 'stock_in' ? 'Phiếu nhập kho đã được ghi nhận.' : 'Phiếu xuất kho đã được ghi nhận.')
      router.refresh()
    } catch (error) {
      notifyError(error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="seller-admin-shell">
      <SellerAdminSidebar activeSection={activeSection} onSelect={selectSection} newOrderCount={newOrderCount} shopName={shop.shopName} />
      <div className="seller-admin-main">
        <header className="admin-topbar">
          <label className="admin-search"><Search aria-hidden="true" /><span className="sr-only">Tìm kiếm trong cửa hàng</span><input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Tìm kiếm sản phẩm, đơn hàng…" /></label>
          <div className="admin-top-actions">
            <Link className="admin-icon-button" href="/shop" aria-label="Xem gian hàng"><CircleHelp aria-hidden="true" /></Link>
            <button className="admin-icon-button admin-notification" type="button" aria-label="Mở nhật ký hoạt động" onClick={() => selectSection('activity')}><Bell aria-hidden="true" /></button>
            <div className="admin-user"><span className="admin-user-avatar">{shop.shopName.slice(0, 1).toLocaleUpperCase()}</span><span>{shop.shopName}<small>Quản trị viên</small></span></div>
            <SignOutButton />
          </div>
        </header>
        {isSectionLoading ? <div className="admin-section-loading" role="status" aria-label="Đang tải nội dung"><span className="sr-only">Đang tải mục mới…</span></div> : null}
        <div className="admin-main-content" aria-busy={isSectionLoading}>
          {activeSection !== 'products' ? <ActionError message={notice} /> : null}

          {activeSection === 'guide' ? <SellerUserGuide onNavigate={selectSection} /> : null}

          {activeSection === 'overview' ? <SellerOverview shopName={shop.shopName} orders={orders} products={products} entries={financialEntries} inventoryItems={inventoryItems} inventoryMovements={inventoryMovements} onNavigate={selectSection} /> : null}

          {activeSection === 'analytics' ? <SellerAnalytics orders={orders} onNavigate={selectSection} /> : null}

          {activeSection === 'pos' ? <SellerPos products={products} onCreateOrder={createPosOrder} /> : null}

          {activeSection === 'shipping' ? <SellerShippingPanel orders={orders} searchQuery={searchQuery} onNavigate={selectSection} onUpdateStatus={updateOrderStatus} onPrint={printInvoice} /> : null}

          {activeSection === 'customers' ? (
            <section className="workspace-panel" aria-labelledby="customers-title">
              <div className="panel-heading"><div><p className="eyebrow">HỒ SƠ KHÁCH MUA</p><h2 id="customers-title">Khách hàng</h2><p className="panel-description">Lưu hồ sơ riêng cho cửa hàng. Đơn hàng đã hoàn tất được tính vào hạng thành viên.</p></div><span className="result-count">{customerRecords.length} khách hàng</span></div>
              <form className="customer-create-form" onSubmit={handleCustomerSubmit}>
                <div className="editor-heading"><h3>Thêm khách hàng</h3><p>Số điện thoại được dùng để cập nhật đúng hồ sơ khi khách quay lại.</p></div>
                <div className="editor-grid">
                  <div className="field"><label htmlFor="customer-name">Tên khách hàng</label><input id="customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} minLength={2} maxLength={120} required /></div>
                  <div className="field"><label htmlFor="customer-phone">Số điện thoại</label><input id="customer-phone" type="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} minLength={8} maxLength={32} required /></div>
                  <div className="field"><label htmlFor="customer-email">Email <span>(không bắt buộc)</span></label><input id="customer-email" type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} maxLength={254} /></div>
                  <div className="field"><label htmlFor="customer-address">Địa chỉ</label><input id="customer-address" value={customerAddress} onChange={(event) => setCustomerAddress(event.target.value)} maxLength={240} /></div>
                  <div className="field field-wide"><label htmlFor="customer-note">Ghi chú</label><input id="customer-note" value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} maxLength={500} placeholder="Sở thích, lưu ý giao hàng…" /></div>
                </div>
                <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu khách hàng'}</button>
              </form>
              {customerRecords.length ? <div className="customer-list">{customerRecords.filter((customer) => `${customer.name} ${customer.email} ${customer.phone}`.toLocaleLowerCase('vi').includes(searchQuery.toLocaleLowerCase('vi'))).map((customer) => <article className="customer-row" key={customer.id}><span className="admin-user-avatar">{customer.name.slice(0, 1).toLocaleUpperCase()}</span><div><strong>{customer.name}</strong><span>{customer.email || 'Chưa có email'} · {customer.phone}</span></div><span className={`customer-tier customer-tier-${customer.tier === 'Thân thiết' ? 'loyal' : customer.tier === 'Quen thuộc' ? 'regular' : 'new'}`}>{customer.tier} · {customer.orderCount} đơn</span><strong>{money.format(customer.totalSpent)}</strong></article>)}</div> : <div className="empty-state compact-empty"><h3>Chưa có hồ sơ khách hàng</h3><p>Thêm thủ công tại đây hoặc lưu đơn hàng đầu tiên để tạo hồ sơ tự động.</p></div>}
            </section>
          ) : null}

          {activeSection === 'promotions' ? (
            <section className="workspace-panel" aria-labelledby="promotions-title"><div className="panel-heading"><div><p className="eyebrow">ƯU ĐÃI CỬA HÀNG</p><h2 id="promotions-title">Khuyến mại</h2><p className="panel-description">Quản lý chương trình giảm giá cho sản phẩm.</p></div></div><div className="empty-state compact-empty"><span className="empty-mark" aria-hidden="true">%</span><h3>Chưa có chương trình khuyến mại</h3><p>Phiên bản dữ liệu hiện tại chưa lưu quy tắc giảm giá; đơn hàng vẫn tính theo giá bán niêm yết.</p></div></section>
          ) : null}

          {activeSection === 'reports' ? (
            <section className="workspace-panel" aria-labelledby="reports-title"><div className="panel-heading"><div><p className="eyebrow">HIỆU QUẢ KINH DOANH</p><h2 id="reports-title">Báo cáo</h2><p className="panel-description">Số liệu lấy từ sổ thu chi và đơn hàng của cửa hàng.</p></div></div><div className="finance-summary"><article><span>Doanh thu 7 ngày</span><strong>{money.format(reports.weeklyIncome)}</strong></article><article><span>Chi phí 7 ngày</span><strong>{money.format(reports.weeklyExpenses)}</strong></article><article><span>Doanh thu tháng này</span><strong>{money.format(reports.monthlyIncome)}</strong></article><article><span>Đơn hàng hoàn tất</span><strong>{orders.filter((order) => order.status === 'completed').length}</strong></article></div><section className="admin-card dashboard-chart-card"><div className="admin-card-heading"><div><h3>Thu và chi theo thời gian</h3><p>Chọn ngày, tuần hoặc tháng trong biểu đồ</p></div></div><SalesChart entries={financialEntries} /></section></section>
          ) : null}


          {activeSection === 'invoices' ? (
            <section className="workspace-panel" aria-labelledby="invoices-title"><div className="panel-heading"><div><p className="eyebrow">PHIẾU BÁN HÀNG</p><h2 id="invoices-title">In hóa đơn</h2><p className="panel-description">Mở bản xem trước và in phiếu bán hàng nội bộ cho từng đơn đã ghi nhận.</p></div><div className="panel-heading-actions"><span className="result-count">{orders.length} đơn hàng</span><button className="button button-outline" type="button" onClick={() => selectSection('templates')}>Mẫu hóa đơn</button></div></div>{orders.length ? <div className="invoice-order-list">{orders.map((order) => <article className="invoice-order-row" key={order.id}><div><strong>#{order.id.slice(0, 8).toUpperCase()} · {order.buyerName}</strong><span>{new Date(order.createdAt).toLocaleString('vi-VN')} · {order.items.length} dòng sản phẩm</span></div><strong>{money.format(order.totalAmount)}</strong><div className="invoice-print-actions"><button className="button button-outline" type="button" onClick={() => printInvoice(order)}>In hóa đơn</button><button className="button button-quiet" type="button" onClick={() => printInvoice(order, 'pick-list')}>Phiếu nhặt hàng</button></div></article>)}</div> : <div className="empty-state compact-empty"><h3>Chưa có đơn để in</h3><p>Tạo hoặc nhận đơn hàng trước khi in phiếu bán hàng.</p><button className="button button-primary" type="button" onClick={() => selectSection('pos')}>Tạo đơn tại quầy</button></div>}</section>
          ) : null}

          {activeSection === 'tax' ? (
            <section className="workspace-panel" aria-labelledby="tax-title">
              <div className="panel-heading"><div><p className="eyebrow">CÔNG CỤ THAM KHẢO CHO HỘ KINH DOANH</p><h2 id="tax-title">Ước tính thuế và bảng kê</h2><p className="panel-description">Nhập doanh thu và tỷ lệ cần tham khảo để xem phép tính nhanh; xuất bảng kê từ sổ thu chi theo kỳ.</p></div></div>
              <div className="tax-layout">
                <form className="finance-entry-form form-stack" onSubmit={(event) => event.preventDefault()}>
                  <div className="field"><label htmlFor="tax-base">Doanh thu làm căn cứ ước tính</label><CurrencyInput id="tax-base" value={taxAmount} onChange={setTaxAmount} maxAmount={1000000000} /><small>Nhập số tiền theo chứng từ hoặc kỳ cần tính.</small></div>
                  <div className="field"><label htmlFor="tax-rate">Tỷ lệ giả định do bạn chọn</label><select id="tax-rate" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} required><option value="">Chọn tỷ lệ</option><option value="0">0%</option><option value="0.5">0,5%</option><option value="1">1%</option><option value="1.5">1,5%</option><option value="2">2%</option><option value="3">3%</option><option value="5">5%</option><option value="8">8%</option><option value="10">10%</option></select></div>
                </form>
                <div className="tax-result-card"><span>Thuế ước tính trên doanh thu nhập</span><strong>{money.format(calculatedTax)}</strong><div><span>Doanh thu trước thuế</span><b>{money.format(Number(taxAmount) || 0)}</b></div><div><span>Tổng sau thuế tham khảo</span><b>{money.format(taxTotal)}</b></div><p>Phép tính: doanh thu × tỷ lệ đã chọn.</p></div>
              </div>
              <section className="tax-export-card" aria-labelledby="tax-export-title"><div><h3 id="tax-export-title">Bảng kê thuế để mở bằng Excel</h3><p>Xuất tổng thu, tổng chi, chênh lệch, tỷ lệ bạn chọn và chi tiết từng bút toán trong kỳ.</p></div><ReportExportControls from={reportFrom} to={reportTo} onFromChange={setReportFrom} onToChange={setReportTo} onExport={() => exportReport('tax')} disabled={!reportRangeValid || !taxRate || pending} title={pending ? 'Đang xuất…' : 'Tải bảng thuế Excel (CSV)'} /></section>
              <p className="tax-disclaimer">Đây là công cụ ước tính nội bộ, không xác định nghĩa vụ thuế thực tế và tệp xuất không phải tờ khai thuế chính thức. Thuế suất hộ kinh doanh thay đổi theo ngành nghề, doanh thu và quy định hiện hành; vui lòng đối chiếu với cơ quan thuế hoặc kế toán trước khi kê khai.</p>
            </section>
          ) : null}

          {activeSection === 'settings' ? (
            <SellerGeneralSettings shop={shop} settings={getSellerSettings(shop.settings)} inventoryCount={inventoryItems.length} onNavigate={selectSection} />
          ) : null}

          {activeSection === 'employees' ? (
            <section className="workspace-panel" aria-labelledby="employees-title"><div className="panel-heading"><div><p className="eyebrow">TÀI KHOẢN CỬA HÀNG</p><h2 id="employees-title">Quản lý nhân viên</h2><p className="panel-description">Tài khoản có quyền truy cập dữ liệu trong cửa hàng.</p></div></div><div className="employee-account-card"><span className="admin-user-avatar">{shop.shopName.slice(0, 1).toLocaleUpperCase()}</span><div><strong>{shop.shopName}</strong><span>Chủ cửa hàng · Tài khoản đang hoạt động</span></div><span className="status-pill status-completed">Đang hoạt động</span></div><div className="empty-state compact-empty"><h3>Quản lý quyền nhân viên chưa được bật</h3><p>Ứng dụng hiện chưa có bảng phân quyền nhân viên riêng; không hiển thị nút tạo tài khoản giả. Tài khoản chủ cửa hàng vẫn được giới hạn theo phiên đăng nhập.</p></div></section>
          ) : null}

          {activeSection === 'templates' ? <SellerPrintTemplates shopName={shop.shopName} contactPhone={shop.contactPhone} settings={shop.settings} orders={orders} movements={inventoryMovements.map((movement) => ({ ...movement, unit: inventoryItems.find((item) => item.name === movement.itemName)?.unit ?? '' }))} entries={financialEntries} onNavigate={selectSection} onPrintOrder={printInvoice} onPrintMovement={printInventoryMovement} onPrintEntry={printFinanceVoucher} /> : null}

          {activeSection === 'activity' ? (
            <section className="workspace-panel" aria-labelledby="activity-title"><div className="panel-heading"><div><p className="eyebrow">DÒNG THỜI GIAN CỬA HÀNG</p><h2 id="activity-title">Nhật ký hoạt động</h2><p className="panel-description">Tổng hợp các đơn hàng và bút toán gần đây.</p></div></div><div className="activity-list">{[...orders.map((order) => ({ id: order.id, date: new Date(order.createdAt), label: `Đơn hàng ${order.id.slice(0, 8)} · ${order.buyerName}`, detail: statusLabels[order.status] ?? order.status, amount: order.totalAmount })), ...financialEntries.map((entry) => ({ id: entry.id, date: new Date(`${entry.entryDate}T12:00:00`), label: entry.description, detail: financeCategoryLabels[entry.category] ?? entry.category, amount: entry.amount }))].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 20).map((entry) => <article className="activity-row" key={entry.id}><span className="activity-dot" /><div><strong>{entry.label}</strong><span>{entry.detail} · {entry.date.toLocaleString('vi-VN')}</span></div><b>{money.format(entry.amount)}</b></article>)}{orders.length === 0 && financialEntries.length === 0 ? <div className="empty-state compact-empty"><h3>Chưa có hoạt động</h3><p>Thay đổi đơn hàng và các giao dịch thu chi sẽ xuất hiện tại đây.</p></div> : null}</div></section>
          ) : null}

          {activeSection === 'products' ? (
            <section className="workspace-panel" aria-labelledby="products-title">
              <div className="panel-heading">
                <div><p className="eyebrow">QUẢN LÝ DANH MỤC VÀ HÀNG HÓA</p><h2 id="products-title">Danh sách sản phẩm</h2><p className="panel-description">Quản lý thông tin, giá bán và trạng thái từng sản phẩm trong cửa hàng.</p></div>
                {products.length > 0 && !isCreatingProduct ? <button className="button button-primary" type="button" onClick={() => setIsCreatingProduct(true)}><Plus aria-hidden="true" /> Thêm sản phẩm</button> : <span className="result-count">{products.length} sản phẩm</span>}
              </div>
              <ActionError message={notice} />
              {products.length > 0 && !isCreatingProduct ? <div className="product-category-tabs" role="group" aria-label="Lọc sản phẩm theo danh mục">
                <button className={selectedProductCategory === 'all' ? 'is-active' : ''} type="button" aria-pressed={selectedProductCategory === 'all'} onClick={() => setSelectedProductCategory('all')}>Tất cả <span>{products.length}</span></button>
                {Object.entries(categoryLabels).map(([key, label]) => <button className={selectedProductCategory === key ? 'is-active' : ''} type="button" aria-pressed={selectedProductCategory === key} key={key} onClick={() => setSelectedProductCategory(key)}>{label}<span>{products.filter((product) => product.category === key).length}</span></button>)}
              </div> : null}
              {isCreatingProduct ? <form className="product-editor" onSubmit={handleProductSubmit}>
                <div className="product-form-topline"><div className="editor-heading"><h3>Thêm sản phẩm mới</h3><p>Thông tin sản phẩm sẽ được lưu riêng cho gian hàng của bạn.</p></div><button className="button button-outline" type="button" onClick={() => setIsCreatingProduct(false)}>Hủy</button></div>
                <div className="editor-grid">
                  <div className="field"><div className="field-label-row"><label htmlFor="product-name">Tên sản phẩm</label><button className="text-button" type="button" onClick={() => openProductContentAssistant('name')}><Sparkles aria-hidden="true" /> Gợi ý bằng AI</button></div><input id="product-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} placeholder="Nhập tên sản phẩm" required /></div>
                  <div className="field"><label htmlFor="product-category">Danh mục</label><select id="product-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="ceramics">Gốm sứ</option><option value="textiles">Dệt may</option><option value="bamboo">Mây tre</option><option value="lacquer">Sơn mài</option><option value="other">Khác</option></select></div>
                  <div className="field"><label htmlFor="product-sku">Mã SKU</label><input id="product-sku" value={sku} onChange={(event) => setSku(event.target.value.toUpperCase())} minLength={2} maxLength={80} pattern="[A-Za-z0-9._-]+" title="Chỉ dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới" placeholder="VD: GHR-GOM-001" required /></div>
                  <div className="field"><label htmlFor="product-barcode">Mã vạch <span>(không bắt buộc)</span></label><input id="product-barcode" value={barcode} onChange={(event) => setBarcode(event.target.value)} maxLength={80} placeholder="Quét hoặc nhập mã vạch" /></div>
                  <div className="field"><label htmlFor="product-unit">Đơn vị</label><input id="product-unit" value={unit} onChange={(event) => setUnit(event.target.value)} minLength={1} maxLength={24} required /></div>
                  <div className="field field-wide"><div className="field-label-row"><label htmlFor="product-description">Mô tả sản phẩm</label><button className="text-button" type="button" onClick={() => openProductContentAssistant('description')}><Sparkles aria-hidden="true" /> Viết mô tả bằng AI</button></div><textarea id="product-description" name="description" value={description} onChange={(event) => setDescription(event.target.value)} rows={5} maxLength={2000} placeholder="Chất liệu, kỹ thuật chế tác, kích thước và câu chuyện đằng sau sản phẩm…" /></div>
                  <div className="editor-section-label field-wide"><h4>Chi phí, giá bán và thuế</h4><p>Giá bán niêm yết là giá khách phải trả; thuế được tính là phần đã bao gồm trong giá này.</p><button className="button button-outline inline-pricing-trigger" type="button" onClick={() => void getProductPriceRecommendation()} disabled={pending}><Sparkles aria-hidden="true" /> {pending ? 'Đang nghiên cứu giá…' : 'AI nghiên cứu giá cho sản phẩm này'}</button></div>
                  <div className="field"><label htmlFor="material-cost">Chi phí vật liệu</label><CurrencyInput id="material-cost" value={materialCost} onChange={setMaterialCost} maxAmount={100000000} required /></div>
                  <div className="field"><label htmlFor="labor-cost">Chi phí lao động</label><CurrencyInput id="labor-cost" value={laborCost} onChange={setLaborCost} maxAmount={100000000} required /></div>
                  <div className="field"><label htmlFor="selling-price">Giá bán (đã gồm thuế)</label><CurrencyInput id="selling-price" value={price} onChange={setPrice} maxAmount={100000000} required /></div>
                  <div className="field"><label htmlFor="compare-at-price">Giá niêm yết so sánh <span>(không bắt buộc)</span></label><CurrencyInput id="compare-at-price" value={compareAtPrice} onChange={setCompareAtPrice} maxAmount={100000000} /></div>
                  <div className="field"><label htmlFor="product-tax-rate">Thuế suất tham khảo (%)</label><input id="product-tax-rate" type="number" min="0" max="100" step="0.01" value={productTaxRate} onChange={(event) => setProductTaxRate(event.target.value)} /><small>Chỉ dùng để tách phần thuế đã nằm trong giá bán, không tự cộng thêm.</small></div>
                  {Number(price) > 0 && Number(productTaxRate) > 0 ? <p className="inline-tip field-wide">Phần thuế ước tính đã gồm trong giá: <strong>{money.format(Number(price) * Number(productTaxRate) / (100 + Number(productTaxRate)))}</strong>. Vui lòng xác nhận tỷ lệ phù hợp với sản phẩm.</p> : null}
                  <div className="editor-section-label field-wide"><h4>Trưng bày và tồn kho</h4><p>Ảnh sản phẩm và số lượng ban đầu sẽ được đưa vào kho chính; sau đó có thể chuyển giữa các kho.</p></div>
                  <div className="field"><label htmlFor="stock-quantity">Số lượng ban đầu</label><input id="stock-quantity" name="stockQuantity" type="number" min="0" max="10000" defaultValue="1" required /></div>
                  <div className="field"><label htmlFor="stock-unit-info">Đơn vị tồn kho</label><input id="stock-unit-info" value={unit} readOnly aria-describedby="stock-unit-help" /><small id="stock-unit-help">Đơn vị được lấy từ thông tin sản phẩm.</small></div>
                  <div className="field field-wide"><label htmlFor="product-images">Ảnh sản phẩm</label><ProductImageManager images={imageFiles} onChange={setImageFiles} onNotice={(message, kind) => kind === 'success' ? notifySuccess(message) : notifyError(message)} disabled={pending} /></div>
                </div>
                {recommendation ? <p className="inline-tip">Gợi ý giá mục tiêu: <strong>{money.format(recommendation.targetPrice)}</strong>. <button className="text-button" type="button" onClick={() => setPrice(String(recommendation.targetPrice))}>Dùng mức giá này</button></p> : null}
                <div className="editor-footer"><div className="field"><label htmlFor="product-status">Trạng thái</label><select id="product-status" name="status" defaultValue="draft"><option value="draft">Lưu bản nháp</option><option value="published">Đăng bán</option></select></div><button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Lưu sản phẩm'}</button></div>
              </form> : null}
              {!isCreatingProduct && metafieldProductId && products.find((product) => product.id === metafieldProductId) ? <ProductMetafieldEditor key={metafieldProductId} product={products.find((product) => product.id === metafieldProductId)!} onClose={() => setMetafieldProductId(null)} /> : null}
              {products.length === 0 && !isCreatingProduct ? <div className="empty-state product-empty-state"><span className="empty-mark" aria-hidden="true"><Package aria-hidden="true" /></span><h3>Cửa hàng của bạn chưa có sản phẩm nào</h3><p>Thêm sản phẩm đầu tiên, điền giá bán và tải ảnh để bắt đầu đăng bán.</p><button className="button button-primary" type="button" onClick={() => setIsCreatingProduct(true)}><Plus aria-hidden="true" /> Thêm sản phẩm</button></div> : null}
              {products.length > 0 && !isCreatingProduct ? <div className="seller-product-list">{products.filter((product) => (selectedProductCategory === 'all' || product.category === selectedProductCategory) && `${product.name} ${product.sku ?? ''} ${product.barcode ?? ''} ${categoryLabels[product.category] ?? product.category}`.toLocaleLowerCase('vi').includes(searchQuery.toLocaleLowerCase('vi'))).map((product) => <article className="seller-product-row" key={product.id}><div className="seller-product-image">{product.imageUrls[0] ? <img src={product.imageUrls[0]} alt={product.name} /> : <span aria-hidden="true">TP</span>}</div><div className="seller-product-info"><strong>{product.name}</strong><span>{categoryLabels[product.category] ?? product.category} · {money.format(product.price)} · {product.stockQuantity} {product.unit}</span><small>SKU: {product.sku || `TP-${product.id.slice(0, 8).toUpperCase()}`}{product.barcode ? ` · Mã vạch ${product.barcode}` : ''}</small></div><span className={`status-pill status-${product.status}`}>{statusLabels[product.status] ?? product.status}</span><button className="button button-outline" type="button" onClick={() => setMetafieldProductId(product.id)} aria-label={`Thông tin bổ sung cho ${product.name}`}>Thông tin bổ sung</button><button className="button button-outline" type="button" onClick={() => printProductSku(product)}>In nhãn SKU</button>{product.status === 'draft' ? <button className="button button-outline" type="button" onClick={() => updateProductStatus(product.id, 'published')}>Đăng bán</button> : product.status === 'published' ? <button className="button button-quiet" type="button" onClick={() => updateProductStatus(product.id, 'draft')}>Tạm ẩn</button> : null}</article>)}</div> : null}
            </section>
          ) : null}

      {(activeSection === 'orders' || activeSection === 'processing') ? (
        <section className="workspace-panel" aria-labelledby="orders-title">
          <div className="panel-heading"><div><p className="eyebrow">KẾT NỐI VỚI KHÁCH HÀNG</p><h2 id="orders-title">{activeSection === 'processing' ? 'Xử lý đơn hàng mới' : 'Đơn hàng'}</h2><p className="panel-description">Xác nhận yêu cầu, đánh dấu hoàn tất và in phiếu bán hàng.</p></div><div className="panel-heading-actions"><span className="result-count">{activeSection === 'processing' ? newOrderCount : orders.length} đơn</span><button className="button button-primary" type="button" onClick={() => selectSection('pos')}><Plus aria-hidden="true" />Thêm đơn hàng</button></div></div>
          {orders.filter((order) => (activeSection !== 'processing' || order.status === 'new') && `${order.buyerName} ${order.buyerEmail} ${order.buyerPhone} ${order.id}`.toLocaleLowerCase('vi').includes(searchQuery.toLocaleLowerCase('vi'))).length ? <div className="order-list">{orders.filter((order) => (activeSection !== 'processing' || order.status === 'new') && `${order.buyerName} ${order.buyerEmail} ${order.buyerPhone} ${order.id}`.toLocaleLowerCase('vi').includes(searchQuery.toLocaleLowerCase('vi'))).map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><div><span className={`status-pill status-${order.status}`}>{statusLabels[order.status] ?? order.status}</span><h3>{order.buyerName}</h3></div><strong>{money.format(order.totalAmount)}</strong></div><p className="order-contact">{order.buyerEmail} · {order.buyerPhone}</p><ul className="order-items">{order.items.map((item, index) => <li key={`${order.id}-${index}`}><span>{item.productName} × {item.quantity}</span><span>{money.format(item.lineTotal)}</span></li>)}</ul>{order.note ? <p className="order-note">Lời nhắn: {order.note}</p> : null}{order.deliveryInfo?.method ? <p className="order-delivery"><Truck aria-hidden="true" /><span><strong>{shippingMethodLabels[order.deliveryInfo.method]}</strong>{order.deliveryInfo.address ? <small>{order.deliveryInfo.address}</small> : null}<small>{order.deliveryInfo.carrier ? `Đơn vị vận chuyển: ${order.deliveryInfo.carrier}` : 'Chưa liên kết hãng vận chuyển'}</small></span></p> : null}<div className="order-card-footer"><span>{new Date(order.createdAt).toLocaleDateString('vi-VN')}</span><button className="button button-outline" type="button" onClick={() => printInvoice(order)}>In phiếu</button>{order.status === 'new' ? <><button className="button button-primary" type="button" onClick={() => updateOrderStatus(order.id, 'accepted')}>Xác nhận</button><button className="button button-quiet" type="button" onClick={() => updateOrderStatus(order.id, 'cancelled')}>Từ chối</button></> : order.status === 'accepted' ? <button className="button button-primary" type="button" onClick={() => updateOrderStatus(order.id, 'completed')}>Đánh dấu hoàn tất</button> : null}</div></article>)}</div> : <div className="empty-state compact-empty"><h3>{activeSection === 'processing' ? 'Không có đơn mới cần xử lý' : 'Không tìm thấy đơn hàng'}</h3><p>Các đơn hàng sẽ xuất hiện tại đây sau khi cửa hàng nhận đơn đầu tiên.</p></div>}
        </section>
      ) : null}

      {activeSection === 'finance' ? (
        <section className="workspace-panel" aria-labelledby="finance-title">
          <div className="panel-heading"><div><p className="eyebrow">SỔ THU CHI CỦA XƯỞNG</p><h2 id="finance-title">Thu chi và báo cáo</h2><p className="panel-description">Đơn hàng hoàn tất được ghi thành doanh thu; chi phí nhập kho được ghi tự động.</p></div><div className="panel-heading-actions"><button className="button button-outline" type="button" onClick={() => selectSection('templates')}>Mẫu phiếu thu chi</button></div></div>
          <div className="finance-summary">
            <article><span>Doanh thu 7 ngày</span><strong>{money.format(reports.weeklyIncome)}</strong></article>
            <article><span>Chi phí 7 ngày</span><strong>{money.format(reports.weeklyExpenses)}</strong></article>
            <article><span>Doanh thu tháng này</span><strong>{money.format(reports.monthlyIncome)}</strong></article>
            <article><span>Chi phí tháng này</span><strong>{money.format(reports.monthlyExpenses)}</strong></article>
          </div>
          <ReportExportControls from={reportFrom} to={reportTo} onFromChange={setReportFrom} onToChange={setReportTo} onExport={() => exportReport('ledger')} disabled={!reportRangeValid || pending} title={pending ? 'Đang xuất…' : 'Tải sổ thu chi Excel (CSV)'} />
          <p className="export-helper">CSV UTF-8 có thể mở bằng Excel; bảng xuất được lấy trực tiếp từ sổ của cửa hàng theo khoảng ngày đã chọn.</p>
          <div className="finance-layout">
            <form className="finance-entry-form form-stack" onSubmit={handleFinanceSubmit}>
              <div className="editor-heading"><h3>Ghi vào sổ</h3><p>Cô chú/anh chị hãy chọn đúng khoản thu hoặc khoản chi, nhập số tiền và ghi rõ nguồn gốc để sổ sách luôn dễ đối chiếu.</p></div>
              <div className="field"><label htmlFor="entry-type">Loại bút toán</label><select id="entry-type" name="entryType" defaultValue="expense"><option value="income">Doanh thu</option><option value="expense">Chi phí</option></select></div>
              <div className="field"><label htmlFor="entry-category">Danh mục</label><select id="entry-category" name="category" defaultValue="materials"><option value="sales">Doanh thu bán hàng</option><option value="materials">Nguyên vật liệu</option><option value="labor">Nhân công</option><option value="packaging">Bao bì và vận chuyển</option><option value="operating">Vận hành xưởng</option><option value="other">Khác</option></select></div>
              <div className="field"><label htmlFor="entry-description">Diễn giải</label><input id="entry-description" name="description" minLength={2} maxLength={240} required placeholder="Ví dụ: mua men màu" /></div>
              <div className="finance-form-row"><div className="field"><label htmlFor="entry-amount">Số tiền giao dịch</label><CurrencyInput id="entry-amount" name="amount" value={entryAmount} onChange={setEntryAmount} maxAmount={100000000} ariaDescribedBy="entry-amount-hint" required /><small id="entry-amount-hint">Tự động định dạng số tiền; dùng nút cộng/trừ nhanh bên dưới để nhập thuận tiện hơn.</small></div><div className="field"><label htmlFor="entry-date">Ngày</label><input id="entry-date" name="entryDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div></div>
              <div className="field"><label htmlFor="entry-payment">Kênh thanh toán</label><select id="entry-payment" name="paymentMethod" defaultValue="cash"><option value="cash">Tiền mặt</option><option value="other">Khác</option></select></div>
              <button className="button button-primary button-full" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Ghi vào sổ'}</button>
            </form>
            <div className="finance-ledger">
              <div className="ledger-heading"><h3>Sổ gần đây</h3><span>{financialEntries.length} bút toán</span></div>
              {financialEntries.length ? <div className="ledger-list">{financialEntries.map((entry) => <article className="ledger-row" key={entry.id}><div><strong>{entry.description}</strong><span>{entry.entryDate} · {financeCategoryLabels[entry.category] ?? entry.category}</span></div><strong className={entry.entryType === 'income' ? 'ledger-income' : 'ledger-expense'}>{entry.entryType === 'income' ? '+' : '−'}{money.format(entry.amount)}</strong></article>)}</div> : <div className="empty-state compact-empty"><h3>Sổ thu chi tháng này chưa có giao dịch.</h3><p>Mọi khoản thu chi sẽ được tổng hợp rõ ràng tại đây sau khi bạn ghi nhận giao dịch đầu tiên.</p></div>}
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === 'inventory' ? <ProductWarehouseManager products={products} warehouses={warehouses} movements={productInventoryMovements} /> : null}

      {activeSection === 'inventory' ? (
        <section className="workspace-panel" aria-labelledby="inventory-title">
              <div className="panel-heading"><div><p className="eyebrow">NGUYÊN VẬT LIỆU VÀ TỒN KHO</p><h2 id="inventory-title">Kho vật tư</h2><p className="panel-description">Theo dõi lượng đang có, chi phí nhập và ngưỡng cần bổ sung để xưởng luôn chủ động với đơn hàng mới.</p></div><span className="result-count">{inventoryItems.length} mặt hàng</span></div>
          <form className="inventory-editor" onSubmit={handleInventorySubmit}>
            <div className="editor-heading"><h3>Thêm vật tư</h3><p>Khi có số lượng và đơn giá ban đầu, hệ thống tự ghi nhận khoản chi nhập kho.</p></div>
            <div className="editor-grid">
              <div className="field"><label htmlFor="inventory-name">Tên vật tư</label><input id="inventory-name" name="name" required minLength={2} maxLength={120} placeholder="Đất sét, sợi, gỗ…" /></div>
              <div className="field"><label htmlFor="inventory-unit">Đơn vị tính</label><input id="inventory-unit" name="unit" required maxLength={24} placeholder="kg, mét, bao…" /></div>
              <div className="field"><label htmlFor="inventory-quantity">Số lượng ban đầu</label><input id="inventory-quantity" name="quantity" type="number" step="0.01" min="0" defaultValue="0" required /></div>
              <div className="field"><label htmlFor="inventory-cost">Đơn giá vật tư</label><CurrencyInput id="inventory-cost" name="unitCost" value={inventoryInitialUnitCost} onChange={setInventoryInitialUnitCost} maxAmount={100000000} required /></div>
              <div className="field"><label htmlFor="inventory-reorder">Ngưỡng báo sắp hết</label><input id="inventory-reorder" name="reorderLevel" type="number" step="0.01" min="0" defaultValue="0" required /></div>
            </div>
            <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Thêm vào kho'}</button>
          </form>
          {inventoryItems.length ? <div className="inventory-list">{inventoryItems.map((item) => {
            const lowStock = item.reorderLevel > 0 && item.quantity <= item.reorderLevel
            return <article className="inventory-row" key={item.id}>
              <div className="inventory-info"><strong>{item.name}</strong><span>{money.format(item.unitCost)} / {item.unit}</span></div>
              <div className="inventory-level"><strong>{item.quantity} {item.unit}</strong><span className={lowStock ? 'stock-low' : ''}>{lowStock ? 'Sắp chạm ngưỡng bổ sung' : `Ngưỡng bổ sung: ${item.reorderLevel} ${item.unit}`}</span></div>
              <div className="inventory-adjust"><label className="sr-only" htmlFor={`movement-qty-${item.id}`}>Số lượng điều chỉnh {item.name}</label><input id={`movement-qty-${item.id}`} type="number" min="0.01" step="0.01" value={movementQuantity[item.id] ?? ''} onChange={(event) => setMovementQuantity((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Số lượng" /><label className="sr-only" htmlFor={`movement-cost-${item.id}`}>Đơn giá nhập {item.name}</label><CurrencyInput id={`movement-cost-${item.id}`} value={movementUnitCost[item.id] ?? String(item.unitCost)} onChange={(value) => setMovementUnitCost((current) => ({ ...current, [item.id]: value }))} maxAmount={100000000} quickAmounts={[]} placeholder="Đơn giá nhập" /><button className="button button-outline" type="button" disabled={pending || !movementQuantity[item.id]} onClick={() => recordInventoryMovement(item.id, 'stock_in')}>Nhập</button><button className="button button-quiet" type="button" disabled={pending || !movementQuantity[item.id]} onClick={() => recordInventoryMovement(item.id, 'stock_out')}>Xuất</button></div>
            </article>
          })}</div> : <div className="empty-state compact-empty"><h3>Kho xưởng chưa có vật tư.</h3><p>Thêm đất, sợi, gỗ hoặc vật liệu khác để chủ động theo dõi số lượng và chi phí nhập.</p></div>}
          {inventoryMovements.length ? <div className="inventory-history"><div className="ledger-heading"><h3>Nhật ký nhập xuất</h3><span>{inventoryMovements.length} lần gần nhất</span></div>{inventoryMovements.map((movement) => <article className="ledger-row" key={movement.id}><div><strong>{movement.itemName}</strong><span>{new Date(movement.occurredAt).toLocaleDateString('vi-VN')} · {movement.note || (movement.movementType === 'stock_in' ? 'Nhập kho' : 'Xuất kho')}</span></div><div className="inventory-movement-actions"><strong className={movement.movementType === 'stock_in' ? 'ledger-income' : 'ledger-expense'}>{movement.movementType === 'stock_in' ? '+' : '−'}{movement.quantity}</strong><button className="text-button" type="button" onClick={() => printInventoryMovement(movement)}>In phiếu</button></div></article>)}</div> : null}
        </section>
      ) : null}

      {activeSection === 'pricing' ? (
        <section className="workspace-panel" aria-labelledby="pricing-title">
          <div className="panel-heading pricing-panel-heading"><div><p className="eyebrow">ĐỊNH GIÁ CÓ CƠ SỞ</p><h2 id="pricing-title">Gợi ý định giá</h2><p className="panel-description">Kết hợp chi phí thực tế của xưởng với giá tham khảo và tín hiệu nhu cầu trên thị trường Việt Nam.</p></div></div>
          <ol className="pricing-method-strip" aria-label="Các bước gợi ý định giá">
            <li><span>01</span><strong>Nhập chi phí</strong></li><li><span>02</span><strong>Đối chiếu thị trường</strong></li><li><span>03</span><strong>Chọn mức phù hợp</strong></li>
          </ol>
          <div className="pricing-layout">
            <form className="form-stack pricing-form" onSubmit={getPriceRecommendation}>
              <div className="pricing-form-intro"><span><Sparkles aria-hidden="true" /></span><div><strong>Thông tin tác phẩm</strong><small>Chi phí càng sát thực tế, gợi ý càng hữu ích.</small></div></div>
              <div className="field"><label htmlFor="pricing-name">Tên tác phẩm</label><input id="pricing-name" value={pricingName} onChange={(event) => setPricingName(event.target.value)} minLength={2} maxLength={120} required /></div>
              <div className="field"><label htmlFor="pricing-category">Danh mục so sánh</label><select id="pricing-category" value={pricingCategory} onChange={(event) => setPricingCategory(event.target.value)}><option value="ceramics">Gốm sứ</option><option value="textiles">Dệt may</option><option value="bamboo">Mây tre</option><option value="lacquer">Sơn mài</option><option value="other">Khác</option></select></div>
              <div className="field"><label htmlFor="pricing-description">Đặc điểm cần so sánh <span>(không bắt buộc)</span></label><textarea id="pricing-description" value={pricingDescription} onChange={(event) => setPricingDescription(event.target.value)} maxLength={600} rows={3} placeholder="Chất liệu, kích thước, kỹ thuật, phong cách…" /></div>
              <div className="field"><label htmlFor="pricing-material">Chi phí vật liệu</label><CurrencyInput id="pricing-material" value={pricingMaterial} onChange={setPricingMaterial} maxAmount={100000000} required /></div>
              <div className="field"><label htmlFor="pricing-labor">Chi phí lao động</label><CurrencyInput id="pricing-labor" value={pricingLabor} onChange={setPricingLabor} maxAmount={100000000} required /></div>
              <button className="button button-primary button-full" type="submit" disabled={pending}>{pending ? 'Đang tìm và phân tích thị trường…' : 'Nghiên cứu thị trường và gợi ý giá'}</button>
            </form>
            <div className="pricing-results" aria-live="polite">
              {recommendation ? <>
                <div className="pricing-result-heading"><div><p className="eyebrow">PHÂN TÍCH HOÀN TẤT</p><h3>Khung giá tham khảo</h3></div><span className="pricing-confidence">{recommendation.confidence}</span></div>
                <div className="market-signals" aria-label="Tín hiệu trong gian hàng"><article><span>Sản phẩm cùng danh mục</span><strong>{recommendation.market.listingCount}</strong></article><article><span>Đơn được chấp nhận</span><strong>{recommendation.market.acceptedOrders}</strong></article><article><span>Sản phẩm đã đặt</span><strong>{recommendation.market.acceptedUnits}</strong></article></div>
                <div className="price-options"><article><span>Giá sàn</span><strong>{money.format(recommendation.floorPrice)}</strong><small>Biên gộp {Math.round((1 - (Number(pricingMaterial) + Number(pricingLabor)) / recommendation.floorPrice) * 100)}%</small></article><article className="price-featured"><span>Giá đề xuất</span><strong>{money.format(recommendation.targetPrice)}</strong><small>Biên gộp {Math.round((1 - (Number(pricingMaterial) + Number(pricingLabor)) / recommendation.targetPrice) * 100)}%</small><button className="button button-outline" type="button" onClick={() => { setName(pricingName); setDescription(pricingDescription); setCategory(pricingCategory); setMaterialCost(pricingMaterial); setLaborCost(pricingLabor); setPrice(String(recommendation.targetPrice)); setIsCreatingProduct(true); setActiveSection('products') }}>Dùng cho sản phẩm mới</button></article><article><span>Giá cao cấp</span><strong>{money.format(recommendation.premiumPrice)}</strong><small>Biên gộp {Math.round((1 - (Number(pricingMaterial) + Number(pricingLabor)) / recommendation.premiumPrice) * 100)}%</small></article></div>
                <p className="pricing-rationale">{recommendation.rationale}</p>
                <p className="pricing-market-note">{recommendation.marketNote}</p>
                <section className="external-research" aria-labelledby="external-research-title">
                  <h3 id="external-research-title">Tín hiệu thị trường bên ngoài</h3>
                  <p>{recommendation.marketSummary}</p>
                  <p><strong>Nhu cầu công khai:</strong> {recommendation.demandSignals}</p>
                  {recommendation.comparables.length ? <div className="comparable-list">
                    {recommendation.comparables.map((item, index) => {
                      const source = recommendation.sources[item.sourceIndex]
                      return <article className="comparable-item" key={`${item.sourceIndex}-${index}`}>
                        <div><strong>{item.title}</strong><span>{item.priceText}</span></div>
                        <p>{item.note}</p>
                        {source ? <a href={source.url} target="_blank" rel="noreferrer">Nguồn: {source.title} <span aria-hidden="true">→</span></a> : null}
                      </article>
                    })}
                  </div> : <p className="pricing-market-note">Kết quả tìm kiếm chưa cung cấp đủ giá niêm yết cụ thể để lập bảng so sánh.</p>}
                </section>
                <section className="pricing-sources" aria-labelledby="pricing-sources-title">
                  <h3 id="pricing-sources-title">Nguồn tham khảo ({recommendation.sources.length})</h3>
                  <div className="pricing-source-list">{recommendation.sources.map((source, index) => <a className="pricing-source" href={source.url} target="_blank" rel="noreferrer" key={`${source.url}-${index}`}>
                    <strong>{source.title}</strong><span>{source.excerpt}</span><small>Mở nguồn <span aria-hidden="true">→</span></small>
                  </a>)}</div>
                </section>
              </> : <div className="pricing-empty"><span className="pricing-empty-icon"><Sparkles aria-hidden="true" /></span><p className="eyebrow">GỢI Ý CÓ CĂN CỨ</p><h3>Giá tốt bắt đầu từ giá thành đúng.</h3><p>Nhập thông tin tác phẩm và chi phí để xem ba mức giá tham khảo, các tín hiệu trong gian hàng và nguồn thị trường liên quan.</p><ul><li><span>01</span> Chi phí vật liệu và công làm</li><li><span>02</span> Mức giá sàn, đề xuất, cao cấp</li><li><span>03</span> Nguồn tham khảo để tự kiểm chứng</li></ul></div>}
            </div>
          </div>
        </section>
      ) : null}
        </div>
      </div>
      <SellerAssistant open={assistantOpen} onOpenChange={setAssistantOpen} />
      <PrintableInvoice order={printOrder?.order ?? null} shopName={shop.shopName} contactPhone={shop.contactPhone} settings={shop.settings} variant={printOrder?.variant ?? 'invoice'} />
      <PrintableInventorySlip movement={printMovement?.movement ?? null} shopName={shop.shopName} unit={printMovement?.unit ?? ''} contactPhone={shop.contactPhone} settings={shop.settings} />
      <PrintableFinanceSlip entry={printFinanceEntry} shopName={shop.shopName} contactPhone={shop.contactPhone} settings={shop.settings} />
      <PrintableSkuLabel product={printSkuProduct} shopName={shop.shopName} />
      <ProductContentAssistant
        open={contentDialogOpen}
        kind={contentKind}
        loading={contentLoading}
        error={contentError}
        suggestions={contentSuggestions}
        brief={contentBrief}
        selectedSuggestion={selectedContentSuggestion}
        onBriefChange={setContentBrief}
        onSelect={setSelectedContentSuggestion}
        onEdit={setSelectedContentSuggestion}
        onRegenerate={generateProductContent}
        onClose={() => setContentDialogOpen(false)}
        onApply={applyProductContentSuggestion}
      />
      <SuccessScreen message={successMessage} onClose={() => setSuccessMessage('')} />
    </div>
  )
}
