'use client'

import { useActionState, useState, type ChangeEvent } from 'react'
import { Boxes, FileText, LoaderCircle, MapPin, Receipt, Upload } from 'lucide-react'
import { saveSellerSettings, type SellerSettingsActionState } from '@/app/actions/seller'
import { SuccessScreen } from '@/components/seller-feedback'
import { PhoneInput } from '@/components/phone-input'
import type { SellerSection } from '@/components/seller-admin-sidebar'
import type { SellerSettings } from '@/lib/seller-settings'

type SellerGeneralSettingsProps = {
  shop: { id?: string; shopName: string; bio: string; contactPhone: string | null }
  settings: SellerSettings
  inventoryCount: number
  onNavigate: (section: SellerSection) => void
}

const initialState: SellerSettingsActionState = { status: 'idle', message: '' }

export function SellerGeneralSettings({ shop, settings, inventoryCount, onNavigate }: SellerGeneralSettingsProps) {
  const [state, formAction, pending] = useActionState(saveSellerSettings, initialState)
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl)
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)

  async function uploadLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    setUploadError('')
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setUploadError('Vui lòng chọn tệp hình ảnh.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Logo cần có dung lượng không quá 5 MB.')
      return
    }

    const data = new FormData()
    data.set('file', file)
    data.set('purpose', 'seller-logo')
    setUploading(true)
    try {
      const response = await fetch('/api/uploads', { method: 'POST', body: data })
      const result = await response.json() as { url?: string; error?: string }
      if (!response.ok || !result.url) throw new Error(result.error || 'Không thể tải logo lên. Vui lòng thử lại.')
      setLogoUrl(result.url)
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Không thể tải logo lên. Vui lòng thử lại.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="workspace-panel general-settings-panel" aria-labelledby="settings-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">THIẾT LẬP CỬA HÀNG</p>
          <h2 id="settings-title">Cấu hình chung</h2>
          <p className="panel-description">Quản lý thông tin cửa hàng, khu vực hoạt động và nội dung hiển thị trên chứng từ.</p>
        </div>
      </div>

      <form className="general-settings-form" action={formAction}>
        <input type="hidden" name="logoUrl" value={logoUrl} />

        <section className="admin-card general-settings-card" aria-labelledby="identity-settings-title">
          <div className="admin-card-heading">
            <div><h3 id="identity-settings-title">Thông tin cửa hàng</h3><p>Thông tin này được dùng trong hồ sơ và chứng từ bán hàng.</p></div>
          </div>

          <div className="settings-logo-row">
            <div className="settings-logo-preview" aria-label={logoUrl ? 'Logo hiện tại của cửa hàng' : 'Chưa có logo cửa hàng'}>
              {logoUrl ? <img src={logoUrl} alt="Logo cửa hàng" /> : <span>{shop.shopName.slice(0, 1).toLocaleUpperCase()}</span>}
            </div>
            <div className="settings-logo-copy">
              <strong>Logo cửa hàng</strong>
              <span>JPG, PNG, WebP, GIF, AVIF hoặc BMP · tối đa 5 MB</span>
              <label className="button button-outline settings-upload-button" htmlFor="settings-logo-upload">
                {uploading ? <LoaderCircle aria-hidden="true" className="settings-spinner" /> : <Upload aria-hidden="true" />}
                {uploading ? 'Đang tải lên…' : 'Tải logo lên'}
              </label>
              <input id="settings-logo-upload" className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp" onChange={uploadLogo} disabled={uploading} />
              {uploadError ? <span className="settings-upload-error" role="alert">{uploadError}</span> : null}
            </div>
          </div>

          <div className="editor-grid settings-fields">
            <div className="field"><label htmlFor="settings-shop-name">Tên cửa hàng <span aria-hidden="true">*</span></label><input id="settings-shop-name" name="shopName" defaultValue={shop.shopName} minLength={2} maxLength={100} autoComplete="organization" required /></div>
            <div className="field"><label htmlFor="settings-business-name">Tên pháp lý / tên đơn vị</label><input id="settings-business-name" name="businessName" defaultValue={settings.businessName} maxLength={140} autoComplete="organization" placeholder="Tên hộ kinh doanh hoặc doanh nghiệp" /></div>
            <div className="field"><label htmlFor="settings-tax-code">Mã số thuế</label><input id="settings-tax-code" name="taxCode" defaultValue={settings.taxCode} maxLength={32} autoComplete="off" /></div>
            <div className="field"><label htmlFor="settings-phone">Số điện thoại</label><PhoneInput id="settings-phone" defaultValue={shop.contactPhone ?? ''} /></div>
            <div className="field"><label htmlFor="settings-admin-email">Email quản trị</label><input id="settings-admin-email" name="adminEmail" type="email" defaultValue={settings.adminEmail} maxLength={254} autoComplete="email" placeholder="ban@cuahang.vn" /></div>
            <div className="field"><label htmlFor="settings-notification-email">Email nhận thông báo</label><input id="settings-notification-email" name="notificationEmail" type="email" defaultValue={settings.notificationEmail} maxLength={254} autoComplete="email" placeholder="thongbao@cuahang.vn" /><small className="settings-field-note">Địa chỉ được lưu trong cấu hình; email tự động hiện chưa được bật.</small></div>
            <div className="field field-wide"><label htmlFor="settings-bio">Giới thiệu cửa hàng</label><textarea id="settings-bio" name="bio" defaultValue={shop.bio} maxLength={500} rows={3} /></div>
          </div>
        </section>

        <section className="admin-card general-settings-card" aria-labelledby="storefront-settings-title">
          <div className="admin-card-heading"><div><h3 id="storefront-settings-title">Giao diện gian hàng</h3><p>Chọn cách hiển thị gian hàng công khai của bạn.</p></div></div>
          <div className="editor-grid settings-fields">
            <div className="field"><label htmlFor="storefront-theme">Bố cục sản phẩm</label><select id="storefront-theme" name="storefrontTheme" defaultValue={settings.storefrontTheme}><option value="classic">Tiêu chuẩn</option><option value="compact">Gọn</option></select></div>
            <div className="field"><label htmlFor="storefront-headline">Tiêu đề gian hàng</label><input id="storefront-headline" name="storefrontHeadline" defaultValue={settings.storefrontHeadline} maxLength={120} placeholder="Để trống để dùng tên cửa hàng" /></div>
            {shop.id ? <a className="text-link" href={`/shop/${encodeURIComponent(shop.id)}`} target="_blank" rel="noopener noreferrer">Xem gian hàng công khai ↗</a> : null}
          </div>
        </section>

        <section className="admin-card general-settings-card" aria-labelledby="address-settings-title">
          <div className="admin-card-heading">
            <div><h3 id="address-settings-title">Địa chỉ và khu vực</h3><p>Địa chỉ cửa hàng dùng làm thông tin liên hệ trên chứng từ.</p></div>
            <MapPin aria-hidden="true" className="settings-section-icon" />
          </div>
          <div className="editor-grid settings-fields">
            <div className="field"><label htmlFor="settings-country">Quốc gia / vùng lãnh thổ</label><select id="settings-country" name="country" defaultValue={settings.country}><option>Việt Nam</option><option>Singapore</option><option>Thái Lan</option><option>Nhật Bản</option><option>Hàn Quốc</option><option>Hoa Kỳ</option><option>Khác</option></select></div>
            <div className="field"><label htmlFor="settings-province">Tỉnh / thành phố</label><input id="settings-province" name="province" defaultValue={settings.province} maxLength={100} autoComplete="address-level1" placeholder="Ví dụ: Hà Nội" /></div>
            <div className="field field-wide"><label htmlFor="settings-address">Địa chỉ</label><textarea id="settings-address" name="address" defaultValue={settings.address} maxLength={300} rows={2} autoComplete="street-address" placeholder="Số nhà, đường, phường / xã…" /></div>
          </div>
        </section>

        <section className="admin-card general-settings-card" aria-labelledby="business-settings-title">
          <div className="admin-card-heading">
            <div><h3 id="business-settings-title">Thông tin hoạt động</h3><p>Các thông tin mô tả cách cửa hàng đang vận hành.</p></div>
            <Boxes aria-hidden="true" className="settings-section-icon" />
          </div>
          <div className="editor-grid settings-fields">
            <div className="field"><label htmlFor="settings-sector">Ngành hàng</label><select id="settings-sector" name="businessSector" defaultValue={settings.businessSector}><option value="handmade">Thủ công mỹ nghệ</option><option value="ceramics">Gốm sứ</option><option value="textiles">Dệt may</option><option value="bamboo">Mây tre đan</option><option value="other">Khác</option></select></div>
            <div className="field"><label htmlFor="settings-business-type">Loại hình kinh doanh</label><select id="settings-business-type" name="businessType" defaultValue={settings.businessType}><option value="household">Hộ kinh doanh</option><option value="company">Doanh nghiệp</option><option value="individual">Cá nhân / nghệ nhân</option></select></div>
            <div className="field"><label htmlFor="settings-timezone">Múi giờ</label><select id="settings-timezone" name="timezone" defaultValue={settings.timezone}><option value="Asia/Ho_Chi_Minh">(GMT+07:00) Hà Nội, TP. Hồ Chí Minh</option><option value="Asia/Singapore">(GMT+08:00) Singapore</option><option value="Asia/Tokyo">(GMT+09:00) Tokyo</option><option value="America/Los_Angeles">(GMT-08:00) Los Angeles</option><option value="UTC">UTC</option></select></div>
            <div className="field"><label htmlFor="settings-weight-unit">Đơn vị khối lượng mặc định</label><select id="settings-weight-unit" name="weightUnit" defaultValue={settings.weightUnit}><option value="g">Gam (g)</option><option value="kg">Kilôgam (kg)</option><option value="lb">Pound (lb)</option></select></div>
            <div className="field"><label htmlFor="settings-decimal-precision">Số chữ số thập phân</label><select id="settings-decimal-precision" name="decimalPrecision" defaultValue={String(settings.decimalPrecision)}>{[0, 1, 2, 3, 4].map((value) => <option key={value} value={value}>{value} chữ số</option>)}</select></div>
          </div>
        </section>

        <section className="admin-card general-settings-card" aria-labelledby="invoice-settings-title">
          <div className="admin-card-heading">
            <div><h3 id="invoice-settings-title">Thông tin in trên chứng từ</h3><p>Tùy chỉnh phần nhận diện của phiếu bán hàng và hóa đơn nội bộ.</p></div>
            <Receipt aria-hidden="true" className="settings-section-icon" />
          </div>
          <div className="editor-grid settings-fields">
            <div className="field field-wide"><label htmlFor="settings-invoice-footer">Ghi chú cuối chứng từ</label><textarea id="settings-invoice-footer" name="invoiceFooter" defaultValue={settings.invoiceFooter} maxLength={500} rows={3} placeholder="Lời cảm ơn, chính sách đổi trả hoặc thông tin liên hệ…" /></div>
            <label className="settings-checkbox" htmlFor="settings-show-logo"><input id="settings-show-logo" type="checkbox" name="showInvoiceLogo" defaultChecked={settings.showInvoiceLogo} /><span>Hiển thị logo trên chứng từ khi in</span></label>
          </div>
        </section>

        {state.status === 'error' ? <p className="action-error" role="alert">{state.message}</p> : null}
        <div className="settings-save-bar">
          <span>Thông tin chỉ được sử dụng trong cửa hàng và trên chứng từ nội bộ.</span>
          <button className="button button-primary" type="submit" disabled={pending || uploading}>{pending ? 'Đang lưu…' : 'Lưu cấu hình chung'}</button>
        </div>
      </form>

      <section className="general-settings-shortcuts" aria-labelledby="related-settings-title">
        <div className="admin-card-heading"><div><h3 id="related-settings-title">Thiết lập liên quan</h3><p>Mở nhanh các khu vực vận hành sẵn có trong cửa hàng.</p></div><FileText aria-hidden="true" className="settings-section-icon" /></div>
        <div className="settings-shortcut-grid">
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('processing')}><FileText aria-hidden="true" /><strong>Xử lý đơn hàng</strong><span>Kiểm tra và cập nhật trạng thái đơn</span></button>
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('tax')}><Receipt aria-hidden="true" /><strong>Thuế và kê khai</strong><span>Công cụ ước tính và xuất bảng kê</span></button>
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('templates')}><FileText aria-hidden="true" /><strong>Mẫu in</strong><span>Phiếu bán hàng và phiếu nhặt hàng</span></button>
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('inventory')}><Boxes aria-hidden="true" /><strong>Quản lý kho</strong><span>{inventoryCount} mặt hàng trong sổ kho</span></button>
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('finance')}><Receipt aria-hidden="true" /><strong>Phương thức thanh toán</strong><span>Ghi nhận thu chi trong sổ quỹ</span></button>
          <button type="button" className="settings-shortcut" onClick={() => onNavigate('shipping')}><Boxes aria-hidden="true" /><strong>Vận chuyển</strong><span>Theo dõi và xử lý đơn giao hàng</span></button>
        </div>
      </section>

      <SuccessScreen key={state.savedAt ?? 'settings-save'} message={state.status === 'success' ? state.message : ''} onClose={() => undefined} />
    </section>
  )
}
