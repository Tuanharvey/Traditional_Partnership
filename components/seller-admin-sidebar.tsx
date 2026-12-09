'use client'

import { useState } from 'react'
import {
  BadgePercent,
  ChevronDown,
  Bot,
  BookOpenText,
  Calculator,
  ChartColumn,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  Package,
  Printer,
  Settings2,
  ShoppingCart,
  Sparkles,
  Truck,
  Users,
  Warehouse,
  Wallet,
} from 'lucide-react'

type IconType = typeof LayoutDashboard

export type SellerSection =
  | 'overview' | 'pos' | 'orders' | 'processing' | 'shipping' | 'products'
  | 'inventory' | 'customers' | 'promotions' | 'finance' | 'reports' | 'analytics'
  | 'invoices' | 'tax' | 'settings' | 'employees' | 'templates' | 'activity' | 'pricing' | 'assistant' | 'guide'

type NavItem = { id: SellerSection; label: string; icon: IconType }

const mainItems: NavItem[] = [
  { id: 'pos', label: 'Bán hàng', icon: ShoppingCart },
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'orders', label: 'Đơn hàng', icon: FileText },
  { id: 'processing', label: 'Xử lý đơn hàng', icon: ClipboardCheck },
  { id: 'shipping', label: 'Vận chuyển', icon: Truck },
  { id: 'products', label: 'Sản phẩm', icon: Package },
  { id: 'inventory', label: 'Quản lý kho', icon: Warehouse },
  { id: 'customers', label: 'Khách hàng', icon: Users },
  { id: 'promotions', label: 'Khuyến mại', icon: BadgePercent },
  { id: 'finance', label: 'Sổ quỹ', icon: Wallet },
  { id: 'analytics', label: 'Phân tích', icon: ChartColumn },
  { id: 'reports', label: 'Báo cáo', icon: FileText },
  { id: 'pricing', label: 'Gợi ý định giá', icon: Sparkles },
  { id: 'assistant', label: 'AI trợ lý', icon: Bot },
]

const accountingItems: NavItem[] = [
  { id: 'invoices', label: 'Hóa đơn', icon: FileText },
  { id: 'tax', label: 'Thuế', icon: Calculator }
]

const setupItems: NavItem[] = [
  { id: 'guide', label: 'Hướng dẫn sử dụng', icon: BookOpenText },
  { id: 'settings', label: 'Cấu hình chung', icon: Settings2 },
  { id: 'employees', label: 'Quản lý nhân viên', icon: Users },
  { id: 'templates', label: 'Mẫu in', icon: Printer },
  { id: 'activity', label: 'Nhật ký hoạt động', icon: History },
]

function NavigationGroup({ title, items, activeSection, onSelect, newOrderCount, collapsible = false, expanded = false, onToggle }: {
  title?: string
  items: NavItem[]
  activeSection: SellerSection
  onSelect: (section: SellerSection) => void
  newOrderCount: number
  collapsible?: boolean
  expanded?: boolean
  onToggle?: () => void
}) {
  return (
    <div className={`admin-nav-group${collapsible ? ' is-collapsible' : ''}`}>
      {title ? collapsible ? <button className="admin-nav-heading admin-nav-heading-button" type="button" aria-expanded={expanded} onClick={onToggle}><span>{title}</span><ChevronDown aria-hidden="true" /></button> : <p className="admin-nav-heading">{title}</p> : null}
      {(!collapsible || expanded) ? items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          className={`admin-nav-item${activeSection === id ? ' is-active' : ''}${collapsible ? ' is-subitem' : ''}`}
          type="button"
          aria-current={activeSection === id ? 'page' : undefined}
          onClick={() => onSelect(id)}
        >
          <Icon aria-hidden="true" />
          <span>{label}</span>
          {id === 'orders' && newOrderCount > 0 ? <span className="admin-nav-count">{newOrderCount}</span> : null}
        </button>
      )) : null}
    </div>
  )
}

export function SellerAdminSidebar({ activeSection, onSelect, newOrderCount, shopName }: {
  activeSection: SellerSection
  onSelect: (section: SellerSection) => void
  newOrderCount: number
  shopName: string
}) {
  const [settingsExpanded, setSettingsExpanded] = useState(true)

  return (
    <aside className="seller-admin-sidebar">
      <div className="admin-brand">
        <span className="admin-brand-mark" aria-hidden="true">GHR</span>
        <span className="admin-brand-name">Gánh hàng rong</span>
      </div>
      <div className="admin-shop-switcher">
        <span className="admin-shop-avatar" aria-hidden="true">{shopName.slice(0, 1).toLocaleUpperCase()}</span>
        <span className="admin-shop-name">{shopName}<small>Gian hàng đang hoạt động</small></span>
        <span className="admin-shop-chevron" aria-hidden="true">⌄</span>
      </div>
      <nav className="admin-sidebar-scroll" aria-label="Điều hướng quản trị cửa hàng">
        <NavigationGroup items={mainItems} activeSection={activeSection} onSelect={onSelect} newOrderCount={newOrderCount} />
        <NavigationGroup title="KẾ TOÁN VÀ THUẾ" items={accountingItems} activeSection={activeSection} onSelect={onSelect} newOrderCount={newOrderCount} />
        <NavigationGroup title="CẤU HÌNH" items={setupItems} activeSection={activeSection} onSelect={onSelect} newOrderCount={newOrderCount} collapsible expanded={settingsExpanded} onToggle={() => setSettingsExpanded((expanded) => !expanded)} />
      </nav>
      <div className="admin-sidebar-footer"><span className="admin-plan-dot" /> Gói cơ bản <span>·</span> Trung tâm trợ giúp</div>
    </aside>
  )
}
