import Link from 'next/link'

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand-lockup" href="/" aria-label="Gánh hàng rong — trang chủ">
          <span className="brand-symbol" aria-hidden="true">GHR</span>
          <span className="brand-name">
            <strong>Gánh hàng rong</strong>
            <small>Bảo tồn · Phát triển làng nghề</small>
          </span>
        </Link>
        <nav className="primary-nav" aria-label="Điều hướng chính">
          <Link href="/#mission">Sứ mệnh</Link>
          <Link href="/#community">Cộng đồng</Link>
          <Link href="/shop">Cửa hàng</Link>
        </nav>
        <Link className="header-seller-link" href="/seller/sign-in" aria-label="Không gian người bán">
          <span className="header-seller-label">Không gian người bán</span>
          <span className="header-seller-label-compact" aria-hidden="true">Người bán</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </header>
  )
}
