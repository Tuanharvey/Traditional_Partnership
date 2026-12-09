import type { Metadata } from 'next'
import { OnboardingForm } from '@/components/onboarding-form'
import { SellerWorkspace } from '@/components/seller-workspace'
import { getSellerDashboardData } from '@/lib/data'
import { requireUserId } from '@/lib/session'
import { getSellerSettings } from '@/lib/seller-settings'

export const metadata: Metadata = { title: 'Quản lý cửa hàng' }
export const dynamic = 'force-dynamic'

export default async function SellerDashboardPage() {
  const userId = await requireUserId()
  const data = await getSellerDashboardData(userId)
  if (!data) return <main className="seller-page"><OnboardingForm /></main>

  return (
    <main className="seller-page seller-admin-route">
      <SellerWorkspace
        shop={{ id: data.seller.id, shopName: data.seller.shopName, bio: data.seller.bio, contactPhone: data.seller.contactPhone, settings: getSellerSettings(data.seller.settings) }}
        products={data.products}
        orders={data.orders}
        financialEntries={data.financialEntries}
        inventoryItems={data.inventoryItems}
        inventoryMovements={data.inventoryMovements}
        warehouses={data.warehouses}
        customers={data.customers}
        productInventoryMovements={data.productInventoryMovements}
        reports={data.reports}
      />
    </main>
  )
}
