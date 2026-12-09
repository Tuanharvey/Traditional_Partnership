'use client'

import {
  ArrowRight,
  BookOpenText,
  ChartNoAxesCombined,
  CircleDollarSign,
  Package,
  Printer,
  Settings2,
  ShoppingBag,
  Warehouse,
} from 'lucide-react'
import type { SellerSection } from '@/components/seller-admin-sidebar'

type SellerUserGuideProps = {
  onNavigate: (section: SellerSection) => void
}

const guideCards: {
  section: SellerSection
  title: string
  description: string
  icon: typeof Settings2
  action: string
}[] = [
  {
    section: 'settings',
    title: 'Hoàn thiện hồ sơ xưởng',
    description: 'Cập nhật tên gian hàng, lời giới thiệu và số điện thoại để khách biết câu chuyện phía sau mỗi tác phẩm.',
    icon: Settings2,
    action: 'Mở cấu hình',
  },
  {
    section: 'products',
    title: 'Thêm và trưng bày sản phẩm',
    description: 'Nhập tên, danh mục, câu chuyện, chi phí, giá bán và số lượng. Có thể tải tối đa 6 ảnh JPEG, PNG, WebP, GIF, AVIF hoặc BMP (5 MB mỗi ảnh).',
    icon: Package,
    action: 'Mở sản phẩm',
  },
  {
    section: 'orders',
    title: 'Theo dõi đơn hàng',
    description: 'Xem thông tin khách và sản phẩm, xác nhận hoặc từ chối yêu cầu mới, rồi đánh dấu hoàn tất khi xử lý xong.',
    icon: ShoppingBag,
    action: 'Mở đơn hàng',
  },
  {
    section: 'inventory',
    title: 'Quản lý vật tư',
    description: 'Tạo danh sách nguyên liệu, đặt ngưỡng bổ sung và ghi lại từng lần nhập hoặc xuất kho.',
    icon: Warehouse,
    action: 'Mở quản lý kho',
  },
  {
    section: 'finance',
    title: 'Ghi sổ thu chi',
    description: 'Ghi khoản thu hoặc chi kèm ngày và diễn giải. Báo cáo tổng hợp dữ liệu tài chính và đơn hàng đã ghi nhận.',
    icon: ChartNoAxesCombined,
    action: 'Mở sổ quỹ',
  },
  {
    section: 'pricing',
    title: 'Tham khảo giá bán',
    description: 'Nhập chi phí vật liệu và công lao động để xem mức giá tham khảo cùng nguồn so sánh được cung cấp.',
    icon: CircleDollarSign,
    action: 'Mở gợi ý định giá',
  },
  {
    section: 'invoices',
    title: 'In phiếu bán hàng',
    description: 'Chọn đơn để in phiếu bán hàng hoặc phiếu nhặt hàng với thông tin sản phẩm và khách mua.',
    icon: Printer,
    action: 'Mở hóa đơn',
  },
]

export function SellerUserGuide({ onNavigate }: SellerUserGuideProps) {
  return (
    <section className="workspace-panel seller-user-guide" aria-labelledby="seller-guide-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">GÁNH HÀNG RONG · BẮT ĐẦU NHANH</p>
          <h2 id="seller-guide-title">Hướng dẫn sử dụng</h2>
          <p className="panel-description">Các bước ngắn gọn để thiết lập gian hàng và bắt đầu quản lý công việc của xưởng.</p>
        </div>
      </div>

      <ol className="seller-guide-grid">
        {guideCards.map(({ section, title, description, icon: Icon, action }, index) => (
          <li key={section}>
            <button className="seller-guide-card" type="button" onClick={() => onNavigate(section)}>
              <span className="seller-guide-card-top">
                <span className="seller-guide-index">{String(index + 1).padStart(2, '0')}</span>
                <Icon aria-hidden="true" />
              </span>
              <span className="seller-guide-card-title" role="heading" aria-level={3}>{title}</span>
              <span className="seller-guide-card-description">{description}</span>
              <span className="seller-guide-action">
                {action}<ArrowRight aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ol>

      <aside className="seller-guide-note" aria-labelledby="seller-guide-note-title">
        <BookOpenText aria-hidden="true" />
        <div>
          <h3 id="seller-guide-note-title">Một vài điều cần biết</h3>
          <p>Trạng thái giao nhận được cập nhật thủ công; ứng dụng chưa kết nối hãng vận chuyển hoặc thanh toán trực tuyến. Công cụ thuế chỉ hỗ trợ ước tính theo tỷ lệ bạn chọn, không thay thế tư vấn thuế.</p>
        </div>
      </aside>
    </section>
  )
}
