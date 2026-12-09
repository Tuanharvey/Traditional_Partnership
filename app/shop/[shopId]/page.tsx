import { notFound } from 'next/navigation'
import { ShopCatalog } from '@/components/shop-catalog'
import { getPublicStorefront } from '@/lib/data'
import { getSellerSettings } from '@/lib/seller-settings'

export const dynamic = 'force-dynamic'

export default async function SellerStorefrontPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params
  if (shopId.length > 128) notFound()
  const storefront = await getPublicStorefront(shopId)
  if (!storefront) notFound()
  const settings = getSellerSettings(storefront.settings)

  return (
    <main className={`shop-page storefront-${settings.storefrontTheme}`}>
      <section className="shop-intro">
        {settings.logoUrl ? <img className="storefront-logo" src={settings.logoUrl} alt={`Logo ${storefront.shopName}`} /> : null}
        <p className="eyebrow">GIAN HÀNG CỦA {storefront.shopName}</p>
        <h1>{settings.storefrontHeadline || storefront.shopName}</h1>
        {storefront.bio ? <p>{storefront.bio}</p> : null}
      </section>
      <ShopCatalog products={storefront.products} />
    </main>
  )
}
