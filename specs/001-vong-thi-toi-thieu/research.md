# Research: Vòng thi tối thiểu

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution 2.0.0 và `docs/ARCHITECTURE.md` bản 0.6 (cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Phần yêu cầu nghiệp vụ vẫn giữ.

Mỗi mục: quyết định · lý do · phương án đã loại.

## R1. Front-end tĩnh Vite thay Next.js
- **Quyết định**: Vite + React + TS, build ra trang tĩnh, hai lối vào `index.html` (giáo viên) và `thi.html` (học sinh).
- **Lý do**: Đã thống nhất với thầy Thịnh: không máy chủ dựng trang, đặt Cloudflare Pages + R2 (Vercel tính tiền khi đông). Hai lối vào để gói học sinh nhỏ và không kéo mã giáo viên.
- **Loại**: Next.js xuất tĩnh (nặng hơn, không cần router máy chủ); một lối vào duy nhất (gói học sinh chứa luôn mã giáo viên, khó quét rò rỉ).

## R2. Kiểm SQL không cần Docker: PGlite
- **Quyết định**: Chạy migrations thật trên `@electric-sql/pglite` (Postgres WASM) trong vitest, có pgcrypto; tự tạo vai `anon`, `authenticated`, `service_role` (BYPASSRLS), schema `auth` với `auth.jwt()`/`auth.uid()` đọc `request.jwt.claims`, cấp quyền mặc định giống Supabase (cấp ALL cho anon/authenticated) để chứng minh migration tự thu hồi.
- **Lý do**: Máy không có Docker; vẫn cần chứng minh RLS, vé, rò rỉ trước khi có project. Đã thử: `SET ROLE anon` + RLS + `hmac()` chạy đúng.
- **Giới hạn**: Không có Storage, Auth, Edge thật → phần đó kiểm trên project dev (`tests/bao-mat`).

## R3. Vé học sinh ký số
- **Quyết định**: Vé = `attempt_id.het_han_epoch.chu_ky`, chữ ký = HMAC-SHA256 (pgcrypto) với bí mật nằm trong bảng `private.bi_mat` (schema không mở qua API, sinh ngẫu nhiên lúc migration). Cả cấp vé (RPC nội bộ gọi từ `vao-phong`) lẫn kiểm vé (`luu_bai`, `nop_bai`) đều trong SQL → bí mật không rời CSDL.
- **Hạn vé**: hạn nộp + 5 phút ân hạn + 1 giờ dự phòng; hạn nộp thật kiểm riêng từ CSDL.
- **Loại**: JWT ký ở hàm edge (bí mật phải có ở hai nơi); Supabase anonymous auth cho học sinh (mỗi HS thành người dùng Auth, tốn và lẫn với giáo viên).

## R4. Đóng băng và chấm ở hàm edge, mã chung qua esbuild
- **Quyết định**: `src/may-chu.ts` xuất `dongBangDe()` và `chamBai()`; `npm run build:may-chu` đóng gói thành `supabase/functions/_shared/may-chu.js` (ESM, không phụ thuộc ngoài). `mo-ca` và `may-cham` nhập tệp này.
- **Hàng đợi chấm**: bài `da_nop` có `cham_luc IS NULL`; RPC nội bộ `lay_me_cham(n)` dùng `FOR UPDATE SKIP LOCKED`; `ghi_diem(...)` ghi theo mẻ. Kích hoạt: trang kết quả gọi `may-cham` cho ca của mình (vòng này); sau thêm pg_cron mỗi phút.
- **Chấm lại**: thêm `accepted_answers` → trigger đặt lại `cham_luc = null` các bài đã nộp của ca.

## R5. Kiểm khuôn câu trả lời ở máy chủ
- **Quyết định**: `luu_bai`/`nop_bai` kiểm trong SQL: gói là object, ≤ 64 KB, ≤ 200 câu/gói, mỗi khoá là mã câu có trong đề đóng băng, mỗi giá trị là object có `type` khớp dạng câu của câu đó, mỗi giá trị ≤ 2 KB. Kiểm sâu theo `answerSchema` (zod) làm ở lúc chấm: sai khuôn → 0 điểm.
- **Lý do**: SQL không chạy được zod; hai lớp này đủ chặn rác và tấn công kích thước, chấm vẫn an toàn.

## R6. Tài khoản demo
- **Quyết định**: `supabase.auth.signInAnonymously()` sau cờ `VITE_CHO_DEMO=1`; cần bật "Allow anonymous sign-ins" trong project dev. Giáo viên = `auth.jwt()->>'sub'` (chữ), nên sau đổi sang Firebase (uid chữ) không phải đổi kiểu cột.
- **Loại**: tài khoản chung có mật khẩu trong mã (xem plan Complexity Tracking).

## R7. Đề phát cho học sinh
- **Quyết định**: `mo-ca` tải bản học sinh lên bucket công khai `de-thi` tên `<ma_bam>.json`; `vao-phong` trả đường dẫn. Bucket công khai không có chính sách liệt kê → không liệt kê được đề khác, chỉ tải được khi biết mã băm (SHA-256).
- **Sau**: chuyển sang R2 + CDN, chỉ đổi chỗ tải lên và tiền tố đường dẫn.

## R8. Lưu trên máy học sinh
- **Quyết định**: IndexedDB tự viết (~40 dòng), khoá theo `attempt_id`: câu trả lời, các câu đổi chưa gửi kèm `rev`, số lượt nghe đã dùng. Gửi mỗi 20 s hoặc theo `cho_giay` máy chủ trả (10–60 s); lỗi mạng → khoảng chờ tăng dần ×2 tối đa 60 s + ngẫu nhiên 0–5 s.
- **Loại**: localStorage (đồng bộ, dễ đầy, chặn luồng chính); thư viện idb (thêm phụ thuộc cho vài dòng).

## R9. Thang điểm
- **Quyết định**: Lưu điểm thô và điểm tối đa; điểm thang 10 = thô / tối đa × 10, làm tròn 2 chữ số khi hiển thị (quy tắc làm tròn của trường để tính năng xuất Excel sau).

## R10. Giao diện
- **Quyết định**: Chép khối CSS của bản mẫu đã duyệt (`docs/ban-mau/index.html`) thành `src/dung-chung/giao-dien.css`, dùng lại đúng tên lớp; bản mẫu đã tránh `color-mix`/`light-dark` cho Chrome 109. Bản mẫu theo màu GVĐM (tím), khác UI-CHUAN chung của các app khác; giữ theo bản mẫu vì là app đi cùng GVĐM và đã được duyệt.
