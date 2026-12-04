# Implementation Plan: Vòng thi tối thiểu

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution 2.0.0 và `docs/ARCHITECTURE.md` bản 0.6 (cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Phần yêu cầu nghiệp vụ vẫn giữ.

**Branch**: `001-vong-thi-toi-thieu` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-vong-thi-toi-thieu/spec.md`

Kiến trúc gốc: `docs/ARCHITECTURE.md` (bản 0.4, sẽ nâng 0.5 trong vòng này). Plan này chỉ ghi
quyết định riêng của vòng và chỗ đổi so với ARCHITECTURE, không chép lại.

## Summary

Dựng khung app thật: trang tĩnh Vite + React + TS (hai lối vào: giáo viên `index.html`, học sinh
`thi.html`), mọi xử lý ở Supabase (Postgres + RPC + Edge Functions). Khuôn dạng câu `_contract` + 3 dạng
(trắc nghiệm, đúng/sai 4 ý, trả lời ngắn) + bộ kiểm tra chung; migrations có RLS mọi bảng, không quyền
cho `anon`; 3 lệnh nóng `vao-phong` (edge, cấp vé HMAC) / `luu_bai` / `nop_bai` (RPC kiểm vé dòng đầu);
`tom_tat_ca` cho theo dõi; đóng băng đề (`mo-ca`) và chấm (`may-cham`) ở edge function dùng chung mã
`question-types/*/server.ts` qua một gói esbuild sinh ra; giao diện tối thiểu bám bản mẫu; kịch bản k6 A.

## Technical Context

**Language/Version**: TypeScript 6 (front-end, test, hàm edge Deno), SQL/PLpgSQL (Postgres 15+ của Supabase)

**Primary Dependencies**: React 19, Vite 8, @supabase/supabase-js 2, zod 4 (khuôn dữ liệu dùng chung hai phía).
Dev: vitest, eslint + typescript-eslint, dependency-cruiser, @electric-sql/pglite (Postgres chạy trong Node
để kiểm migration/RLS/RPC không cần Docker), esbuild (đóng gói mã máy chủ cho hàm edge), supabase CLI, k6 (chỉ viết kịch bản).

**Storage**: Postgres (Supabase), bảng theo ARCHITECTURE mục 6; đề đóng băng bản học sinh trên Supabase
Storage bucket công khai, đường dẫn có mã băm (thay CDN/R2 tạm thời); IndexedDB trên máy học sinh.

**Testing**: vitest: (1) test riêng từng dạng câu + bộ kiểm tra chung; (2) test SQL trên PGlite (RLS, vé,
3 lệnh nóng, rò rỉ); (3) kiểm bảo mật chạy thẳng lên project Supabase dev khi có `.env.local` (tự bỏ qua
khi chưa có); (4) dependency-cruiser + quét gói JS học sinh sau build.

**Target Platform**: Trình duyệt Chrome 109+ (máy học sinh Windows 7), Supabase (Singapore), sau là Cloudflare Pages + R2.

**Project Type**: Web app tĩnh + backend-as-a-service.

**Performance Goals**: Kịch bản A: 500 HS vào trong 2 phút, lưu 20 giây/lần, nộp trong 1 phút;
p95 vào < 1 s, lưu < 0,5 s, nộp < 1 s (ARCHITECTURE mục 9).

**Constraints**: Đáp án không xuống trình duyệt; `anon` không quyền bảng; Chrome 109 (build target
`chrome109`, không `color-mix`/`light-dark`); máy thầy không có Docker (dùng `supabase db push` lên project từ xa).

**Scale/Scope**: Vòng này: ~6 màn giáo viên, 4 màn học sinh, 9 bảng, 3 RPC học sinh/giáo viên + vài RPC nội bộ, 3 hàm edge.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Cách vòng này tuân theo | Kết quả |
|---|---|---|
| I. Module, sổ đăng ký | `src/question-types/` theo `_contract`; lõi chỉ nhập `registry.*`; `src/modules/<tên>/index.ts`; luật dependency-cruiser | Đạt |
| II. Đáp án không xuống máy HS | `split()`/`grade()` chỉ chạy trong hàm edge; front-end không nhập `server.ts` (kể cả trang giáo viên); quét gói `thi.html` sau build | Đạt |
| III. CSDL cấm hết | RLS mọi bảng, thu hồi quyền `anon` + quyền mặc định; RPC HS `security definer` kiểm vé dòng đầu; RPC nội bộ chỉ `service_role`; lỗi = mã ngắn | Đạt |
| IV. Dữ liệu tối thiểu | Bảng `students` đúng 4 trường; dữ liệu thử là tên giả sinh trong test | Đạt |
| V. Chịu tải | Mỗi HS ghi 1 dòng `attempts` (fillfactor 70), không bộ đếm chung, theo dõi hỏi 10 s, `rev`, nộp idempotent, đề qua kho tệp tĩnh | Đạt |
| VI. Kiểm tự động | test + lint + build là cổng; bộ kiểm chung, kiểm SQL PGlite, kiểm bảo mật từ xa | Đạt |
| VII. Gọn | Không router, không thư viện IndexedDB/state; hằng số ở `src/dung-chung/hang-so.ts` | Đạt |

Hai chỗ cần ghi lý do (xem Complexity Tracking): tài khoản demo (đăng nhập ẩn danh) và mã máy chủ dùng
chung giữa Node và Deno qua tệp sinh ra.

## Project Structure

### Documentation (this feature)

```text
specs/001-vong-thi-toi-thieu/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── dang-cau.md        khuôn _contract
│   ├── vao-phong.md       hàm edge học sinh
│   ├── rpc.md             luu_bai, nop_bai, tom_tat_ca, RPC giáo viên, RPC nội bộ
│   └── ham-giao-vien.md   mo-ca, may-cham
└── tasks.md
```

### Source Code (repository root)

```text
index.html                      lối vào giáo viên
thi.html                        lối vào học sinh
src/
├── main-giao-vien.tsx
├── main-hoc-sinh.tsx
├── may-chu.ts                  lối vào gói mã máy chủ (esbuild → supabase/functions/_shared/may-chu.js)
├── dung-chung/                 supabase client, hang-so.ts, de-mau.ts, giao-dien.css (từ bản mẫu), HopXacNhan/Toast
├── question-types/
│   ├── _contract/              types.ts, contract.test.ts
│   ├── registry.client.ts      chỉ nhập shared + client
│   ├── registry.server.ts      chỉ nhập shared + server
│   ├── trac-nghiem/            shared.ts, client.tsx, server.ts, viDu.ts, trac-nghiem.test.ts
│   ├── dung-sai/               (như trên)
│   └── tra-loi-ngan/           (như trên, + chuẩn hoá)
├── stimuli/
│   ├── index.ts                sổ đăng ký ngữ liệu phía client
│   ├── passage/                đoạn đọc
│   └── audio/                  giới hạn lượt nghe, tải trước
├── modules/
│   ├── dang-nhap/              tài khoản demo (đăng nhập ẩn danh); sau thêm Google, GVĐM
│   ├── bao-mat/                mã máy, ghi rời màn hình, chặn sao chép (phía HS)
│   ├── lop-hoc/                đọc danh sách dán vào, sinh mã cá nhân
│   ├── de-thi/                 đóng băng đề (chỉ máy chủ)
│   ├── lam-bai/                hàng đợi thay đổi, rev, IndexedDB, khoảng chờ gửi lại (phía HS)
│   ├── cham-diem/              chấm một bài, quy thang 10 (chỉ máy chủ)
│   └── theo-doi/               tính trạng thái hiển thị từ bản tóm tắt
└── app/
    ├── giao-vien/              dang-nhap · de · lop · ca-thi · theo-doi · ket-qua
    └── hoc-sinh/               vao-thi · lam-bai · bien-nhan
supabase/
├── config.toml
├── migrations/                 0001_bang.sql, 0002_rls.sql, 0003_rpc_hoc_sinh.sql, 0004_rpc_giao_vien.sql, 0005_hang_doi_cham.sql, 0006_kiem_bao_mat.sql
└── functions/
    ├── _shared/                may-chu.js (sinh ra, không commit), cors.ts
    ├── vao-phong/
    ├── mo-ca/
    └── may-cham/
scripts/
├── dong-goi-may-chu.mjs        esbuild src/may-chu.ts
└── quet-goi.mjs                quét gói JS học sinh sau build
tests/
├── sql/                        PGlite: nen-supabase.ts (giả lập vai/auth của Supabase), rls, ve, luu-nop, ro-ri
├── bao-mat/                    chạy lên project dev thật (bỏ qua khi thiếu .env.local)
├── quy-tac/                    luật chặn chạy như test (dependency-cruiser API)
└── load/kich-ban-a.js          k6
```

**Structure Decision**: Một gói (không monorepo) cho gọn; ARCHITECTURE 5.3 ghi `apps/web/app/(giao-vien)` của
Next.js, nay đổi thành `src/app/giao-vien` + `src/app/hoc-sinh` của Vite. Trang giáo viên cũng không nhập mã
máy chủ (chặt hơn ARCHITECTURE), nên chỉ một luật chặn chung cho mọi front-end: `modules/de-thi`, `modules/cham-diem`,
`registry.server`, mọi `server.ts` chỉ được nhập từ `src/may-chu.ts` và test.

**Kiểm tay (constitution VI cho phép, ghi rõ):** Chrome 109 thật (phòng máy), SC-001/SC-002 (đo giờ khi đi vòng thật).
Hằng số SQL (5 lần sai mã, 5 phút ân hạn) có test đối chiếu với `hang-so.ts`.

## Thứ tự làm (theo yêu cầu "làm trước giao diện")

1. Khung + cấu hình + git cục bộ (không remote, không push).
2. Dạng câu + bộ kiểm tra chung + luật chặn.
3. Migrations + RPC + kiểm SQL trên PGlite (RLS, vé, rò rỉ).
4. Hàm edge (`vao-phong`, `mo-ca`, `may-cham`) + gói mã máy chủ.
5. Giao diện tối thiểu (giáo viên rồi học sinh), bám bản mẫu.
6. Kịch bản k6 A, kiểm bảo mật từ xa, ARCHITECTURE 0.5, quickstart.
7. Lên project dev khi thầy đã tạo: `db push`, deploy hàm (hỏi trước), đi trọn vòng.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Tài khoản demo = đăng nhập ẩn danh của Supabase (ai có link cũng tạo được "giáo viên" thử) | Thầy chốt một nút demo; không có mật khẩu dùng chung nằm trong mã | Một tài khoản demo chung có mật khẩu trong gói JS: lộ mật khẩu, mọi người chung dữ liệu, test chéo giáo viên vô nghĩa. Bật bằng cờ `VITE_CHO_DEMO`, phải tắt trước khi dùng thật |
| Mã máy chủ (`split`, `grade`) đóng gói bằng esbuild sang tệp sinh ra cho Deno | Một nguồn duy nhất cho chấm điểm (DRY) chạy được cả trong test Node lẫn hàm edge | Viết lại chấm điểm bằng SQL: lặp logic, hai nơi lệch nhau; nhập thẳng `../../src` từ hàm edge: CLI Supabase không chắc đóng gói tệp ngoài `supabase/functions` |
