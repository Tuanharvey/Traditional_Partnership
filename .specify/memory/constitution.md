<!--
Sync Impact Report:
- Version change: 1.0.0 -> 1.1.0 (MINOR: added Principle VI and continuous /ship workflow rule)
- Modified principles: None
- Added principles:
  - VI. Đồng bộ & Triển khai Liên tục qua `/ship` (Continuous GitHub & Vercel Sync)
- Modified sections:
  - Development Workflow & Quality Gates (added mandatory post-edit / post-`/speckit.implement` `/ship` execution)
  - Governance (updated principle count reference)
- Removed sections: None
- Follow-up TODOs: None
-->

# Traditional Partnership Constitution

## Core Principles

### I. Kiến trúc & Ngăn xếp Công nghệ Chuẩn (Stack & App Router Architecture)

Mọi tính năng và mã nguồn ứng dụng BẮT BUỘC (MUST) được xây dựng theo kiến trúc Next.js (App Router) sử dụng TypeScript và Tailwind CSS. Dự án BẮT BUỘC sử dụng `pnpm` làm trình quản lý gói duy nhất (không dùng `npm` hoặc `yarn` để cài đặt gói hoặc thay đổi lockfile). Mọi thay đổi mã nguồn Next.js BẮT BUỘC tuân thủ các quy ước phiên bản hiện hành của dự án được tham chiếu tại `AGENTS.md` và tài liệu nội bộ trong `node_modules/next/dist/docs/`.

### II. Bảo toàn Kết nối Dữ liệu & Xác thực (Database & Auth Preservation - NON-NEGOTIABLE)

Hệ thống đang kết nối sẵn với Neon Postgres qua Drizzle ORM tại `lib/db` (`lib/db/index.ts`, `lib/db/schema.ts`), Better Auth tại `lib/auth.ts` (cùng `lib/auth-client.ts`, `lib/session.ts`), Vercel Blob và Vercel AI Gateway. Mọi tác vụ phát triển TUYỆT ĐỐI KHÔNG ĐƯỢC (MUST NOT) xóa, ghi đè phá vỡ hoặc làm hỏng các kết nối database, cấu hình auth và tích hợp cloud/AI hiện có. Mọi thay đổi liên quan đến dữ liệu hoặc phiên đăng nhập BẮT BUỘC phải tương thích và bảo toàn toàn vẹn hạ tầng sẵn có.

### III. Bảo vệ API Routes Hiện có (Existing API Routes Integrity)

Toàn bộ các API routes hiện có trong `app/api/` (bao gồm `auth`, `assistant`, `customers`, `finance`, `inventory`, `orders`, `pricing`, `product-content`, `product-inventory`, `products`, `reports`, `uploads`, `warehouses`) BẮT BUỘC phải được duy trì khả năng hoạt động ổn định. Không được xóa hoặc phá vỡ hợp đồng request/response và cơ chế bảo vệ của các API routes hiện có khi triển khai tính năng mới.

### IV. Cách ly File Mẫu Cũ ở Thư mục Gốc (Legacy Root Files Isolation)

Các file mẫu/nguyên mẫu cũ ở thư mục gốc như `index.html`, `app.js` (cũng như các file mẫu đi kèm ở root như `index_modular.html`, `config.js`, `styles.css`, `templates.js`) TUYỆT ĐỐI KHÔNG ĐƯỢC (MUST NOT) chỉnh sửa hoặc xóa bỏ. Các file này chỉ đóng vai trò tham khảo di sản; toàn bộ giao diện và logic mới BẮT BUỘC phải phát triển bên trong cấu trúc Next.js App Router (`app/`, `components/`, `lib/`).

### V. Kiểm chứng Build Bắt buộc Sau Mỗi Thay đổi (Mandatory Build Verification Gate)

Sau mỗi lần viết mới hoặc chỉnh sửa mã nguồn xong, BẮT BUỘC (MUST) thực thi lệnh `pnpm build` để kiểm tra lỗi biên dịch TypeScript, cấu trúc App Router và đóng gói sản phẩm trước khi kết thúc công việc. Không được coi bất kỳ thay đổi mã nguồn nào là hoàn tất nếu `pnpm build` chưa chạy thành công với mã thoát `0`.

### VI. Đồng bộ & Triển khai Liên tục qua `/ship` (Continuous GitHub & Vercel Sync)

Sau khi hoàn thành mỗi lần sửa code hoặc kết thúc bước `/speckit.implement`, BẮT BUỘC (MUST) tự động chạy ngay quy trình `/ship` (định nghĩa tại `.agent/workflows/ship.md`) để đẩy code lên nhánh `main` trên GitHub và kích hoạt Vercel cập nhật website online liên tục.

## Technology Stack & Integrations

- **Framework & Runtime**: Next.js (App Router), React, TypeScript (`tsconfig.json`)
- **Styling**: Tailwind CSS (`@tailwindcss/postcss`, `globals.css`)
- **Package Manager**: `pnpm` (`pnpm-lock.yaml`, `package.json`)
- **Database & ORM**: Neon Postgres kết nối qua Drizzle ORM tại `lib/db` (`lib/db/index.ts`, `lib/db/schema.ts`)
- **Authentication**: Better Auth cấu hình tại `lib/auth.ts` và route `app/api/auth/[...all]/route.ts`
- **Storage & AI**: Vercel Blob (`@vercel/blob`, `app/api/uploads/route.ts`) và Vercel AI Gateway (`ai`, `app/api/assistant/route.ts`)

## Development Workflow & Quality Gates

- Mọi lệnh cài đặt phụ thuộc, kiểm tra kiểu và build BẮT BUỘC chạy thông qua `pnpm` (`pnpm build`, `pnpm typecheck`, `pnpm dev`).
- Trước khi chỉnh sửa mã nguồn Next.js, lập trình viên/agent BẮT BUỘC kiểm tra hướng dẫn tương thích phiên bản tại `AGENTS.md` và `node_modules/next/dist/docs/`.
- Cổng kiểm soát trước khi kết thúc: Sau mỗi lần chỉnh sửa code, BẮT BUỘC chạy `pnpm build` và xác nhận thành công trước khi báo cáo hoàn thành.
- Quy trình đồng bộ liên tục: Sau khi hoàn thành mỗi lần sửa code hoặc kết thúc bước `/speckit.implement`, BẮT BUỘC tự động chạy ngay quy trình `/ship` (`.agent/workflows/ship.md`) để kiểm tra `git status`, `git add .`, `git commit`, và `git push origin main`, kích hoạt Vercel tự động deploy bản cập nhật lên môi trường online.
- Không sửa đổi các file mẫu cũ ở thư mục gốc (`index.html`, `app.js`, v.v.) và không làm gián đoạn cấu hình kết nối Neon Postgres, Better Auth, Vercel Blob, Vercel AI Gateway và các routes trong `app/api/`.

## Governance

Hiến pháp này có hiệu lực cao nhất đối với mọi quy trình đặc tả, lập kế hoạch và triển khai mã nguồn trong dự án Traditional Partnership. Mọi bản đặc tả (`/speckit-specify`), kế hoạch kỹ thuật (`/speckit-plan`), danh sách tác vụ (`/speckit-tasks`) và quá trình thực thi (`/speckit-implement`) BẮT BUỘC phải được kiểm tra tuân thủ sáu nguyên tắc cốt lõi nêu trên. Mọi sửa đổi đối với hiến pháp này yêu cầu tài liệu hóa lý do thay đổi, cập nhật phiên bản theo chuẩn Semantic Versioning (`MAJOR` cho thay đổi phá vỡ hoặc gỡ bỏ nguyên tắc, `MINOR` cho bổ sung nguyên tắc/mục mới hoặc mở rộng quy định đáng kể, `PATCH` cho làm rõ câu chữ không đổi ngữ nghĩa) và cập nhật ngày sửa đổi gần nhất (`Last Amended`).

**Version**: 1.1.0 | **Ratified**: 2026-12-09 | **Last Amended**: 2026-12-09
