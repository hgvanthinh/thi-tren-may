# Thi trên máy

App thi định kì trên máy tính đi cùng giaoviendoimoi.com. Trang tĩnh Vite + React + TypeScript (Cloudflare Pages); máy chủ là Firebase project riêng "Thi trên máy" (Firestore + Cloud Functions, vùng `asia-southeast1`). Giáo viên đăng nhập bằng tài khoản Google (Firebase Auth của chính project).

- Kiến trúc: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (bản 0.6.1)
- Luật gốc: [.specify/memory/constitution.md](.specify/memory/constitution.md) (bản 2.1.0)
- Thiết lập Firebase lần đầu: [docs/THIET-LAP-FIREBASE.md](docs/THIET-LAP-FIREBASE.md)
- Máy dev và cách làm hằng ngày: [docs/HUONG-DAN-DEV.md](docs/HUONG-DAN-DEV.md); luật cho Claude Code: [CLAUDE.md](CLAUDE.md)

## Thư mục
| Thư mục | Việc |
|---|---|
| `src/core/` | hằng số, kiểu dữ liệu (đề, Firestore, gọi hàm), lỗi, kết nối Firebase (giáo viên) / gọi hàm bằng fetch (học sinh) |
| `src/features/` | mỗi việc một thư mục, `index.ts` là cửa |
| `src/pages/giao-vien/` | trang giáo viên (MUI, màu GVĐM) |
| `src/pages/hoc-sinh/` | trang học sinh (CSS thuần, không Firebase SDK, không MUI) |
| `src/question-types/`, `src/stimuli/` | dạng câu, ngữ liệu nghe/đọc |
| `functions/src/` | Cloud Functions (package riêng) |
| `firestore.rules` | luật Firestore |

## Lệnh
| Lệnh | Việc |
|---|---|
| `npm install` rồi `npm run cai:ham` | cài gói cho trang và cho Cloud Functions |
| `npm test` | dạng câu + bộ kiểm chung, vé và logic hàm, luật chặn, gói hàm (luật Firestore tự bỏ qua khi chưa có giả lập) |
| `npm run lint` | eslint + dependency-cruiser |
| `npm run build` | tsc + vite + quét gói (đây là lệnh Cloudflare Pages chạy) |
| `npm run build:ham` | kiểm kiểu + đóng gói Cloud Functions vào `functions/lib` + quét khoá |
| `npm run dev` | giáo viên `http://localhost:5173/`, học sinh `http://localhost:5173/hs/` (cần `.env.local`) |
| `npm run gia-lap` + `npm run dev:gia-lap` | chạy với bộ giả lập Firebase trên máy (cần Java), không chạm project thật |
| `npm run test:gia-lap` | kiểm luật Firestore trên giả lập (cần Java) |
| `firebase deploy --only functions:<tenHam>` | Firebase tự deploy khi PR gộp vào `main`; được deploy tay đúng một hàm đang sửa, không deploy khi có lớp đang thi (xem `docs/HUONG-DAN-DEV.md`) |

Không đưa dữ liệu học sinh thật, tệp `.env`, khoá tài khoản dịch vụ vào kho mã; dữ liệu thử là tên giả.

Điều khoản sử dụng và chính sách bảo mật: `public/dieu-khoan/`, `public/chinh-sach-bao-mat/` (sửa thì tăng `PHIEN_BAN_DIEU_KHOAN`, xem `CLAUDE.md` mục Pháp lý).
