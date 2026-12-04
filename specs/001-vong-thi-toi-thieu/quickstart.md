# Quickstart: chạy vòng thi tối thiểu

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution 2.0.0 và `docs/ARCHITECTURE.md` bản 0.6 (cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Phần yêu cầu nghiệp vụ vẫn giữ.

## A. Không cần máy chủ (chạy được ngay)
```powershell
cd "D:\CLAUDE\CODE\thi-tren-may"
npm install
npm test        # dạng câu + bộ kiểm chung + SQL/RLS/vé trên PGlite + luật chặn
npm run lint    # eslint + dependency-cruiser
npm run build   # tsc + vite + quét gói học sinh + đóng gói mã máy chủ
```

## B. Project Supabase dev (thầy tự làm, không gửi khoá vào chat)
1. supabase.com → New project: tên `thi-tren-may-dev`, vùng Singapore, gói miễn phí.
2. Authentication → Sign In / Providers → bật **Allow anonymous sign-ins** (cho nút tài khoản demo).
3. Project Settings → API: chép `Project URL` và khoá `anon` vào `.env.local` (theo `.env.example`), thêm `VITE_CHO_DEMO=1`. Khoá `service_role` chỉ dán vào `.env.local` nếu muốn chạy kiểm bảo mật từ xa.
4. Trong terminal của thầy:
```powershell
npx supabase login
```
```powershell
npx supabase link --project-ref <mã project>
```
5. Claude chạy (sau khi thầy đồng ý): `npm run db:push`, `npm run deploy:ham`.

## C. Đi trọn một vòng
1. `npm run dev` → `http://localhost:5173/` → Vào bằng tài khoản demo → Đề → Tạo đề mẫu → Lớp → dán lớp giả → Mở ca → ghi mã phòng.
2. Cửa sổ ẩn danh: `http://localhost:5173/thi.html` → mã phòng → chọn tên → mã cá nhân → làm → Nộp → biên nhận.
3. Giáo viên: Theo dõi (thấy đã nộp) → Kết quả (điểm thang 10).
4. `npm run kiem:bao-mat` (cần `.env.local` có `service_role`).
