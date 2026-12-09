import { notFound } from 'next/navigation'
import { SellerWorkspace } from '@/components/seller-workspace'

export default function SellerFormPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return (
    <main className="seller-page seller-admin-route">
      <SellerWorkspace
        shop={{ shopName: 'Gian hàng mẫu', bio: '', contactPhone: null }}
        products={[]}
        orders={[]}
        financialEntries={[]}
        inventoryItems={[]}
        inventoryMovements={[]}
        warehouses={[]}
        customers={[]}
        productInventoryMovements={[]}
        reports={{ weeklyIncome: 0, weeklyExpenses: 0, monthlyIncome: 0, monthlyExpenses: 0 }}
      />
    </main>
  )
}
