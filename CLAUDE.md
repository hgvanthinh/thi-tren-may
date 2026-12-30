# CLAUDE.md · Thi trên máy

Hướng dẫn cho Claude Code (và người) làm việc trong kho này. Kho đang **Public**: không ghi gì bí mật vào đây.

## Dự án
- App thi định kì trên máy tính phòng máy, đi cùng giaoviendoimoi.com (GVĐM). Chủ dự án: thầy Thịnh. Dev: thầy Thuận.
- Trang tĩnh Vite + React + TypeScript trên Cloudflare Pages; máy chủ là Firebase project riêng `thi-tren-may`
  (Firestore + Cloud Functions thế hệ 2, vùng `asia-southeast1`). Giáo viên đăng nhập Google bằng Firebase Auth của chính project `thi-tren-may`.
- **Đã có giáo viên và học sinh thật dùng (từ 12/2026).** Đơn vị vận hành ghi trong điều khoản: HO KINH DOANH BAN VAN THINH.
- Trước khi sửa phần lớn, đọc: `.specify/memory/constitution.md` (luật gốc, thắng mọi tài liệu khác),
  `docs/ARCHITECTURE.md`, `README.md`. Hướng dẫn máy dev: `docs/HUONG-DAN-DEV.md`.

## Cách làm việc với người dùng
- Trả lời tiếng Việt, ngắn, dễ hiểu. Người dùng có thể mới với Git/Firebase: nói trước lệnh sẽ làm gì, vì sao.
- Chỗ chưa rõ thì hỏi, không tự đoán. Điều chưa chắc thì nói chưa chắc.
- Việc lớn (đổi cấu trúc, đổi thư viện chính, đổi luật bảo mật, đổi khuôn dữ liệu): nhắc người dùng báo thầy Thịnh trước.

## Git
- Không làm trên `main`, không push lên `main`. Dev làm trên nhánh của mình (ví dụ `thuan`), thầy Thịnh trên `thinh`.
- Đầu phiên: `git switch <nhánh>` rồi `git pull origin main`.
- Xong một việc: lint + test qua → commit → `git push origin <nhánh>` → mở Pull Request vào `main`:
  `gh pr view` xem đã có PR mở chưa; chưa có thì `gh pr create --base main --head <nhánh> --title … --body …`
  (body ghi đã làm gì, đã kiểm gì); đã có thì chỉ push, PR tự cập nhật. Đưa đường dẫn PR cho người dùng.
  GitHub tự chạy kiểm (`.github/workflows/kiem-tra.yml`, xem bằng `gh pr checks`); đỏ thì sửa.
- Gộp PR (thầy Thịnh đồng ý 30/12/2026): sửa nhỏ, không liên quan dữ liệu thì thầy Thuận được tự gộp, không cần báo.
  Việc to (đổi cách lưu dữ liệu, ảnh hưởng dữ liệu sau này, luật Firestore, hạ tầng) phải báo thầy Thịnh trước.
  AI chỉ `gh pr merge` khi thầy Thuận duyệt từng lần; không gộp khi đang có lớp thi.
- Chỉ commit khi người dùng bảo. Không `--force`, không `--no-verify`.

## Deploy: qua PR; deploy tay chỉ TỪNG HÀM theo tên
- Firebase tự deploy khi PR được gộp vào `main` (`.github/workflows/deploy-firebase.yml`): đổi `firestore.rules`/
  `firestore.indexes.json` thì deploy luật; đổi `functions/` hoặc mã dùng chung hàm đóng gói vào thì deploy hàm.
  Trang web do Cloudflare Pages tự build từ `main`. **Gộp PR = đồng ý deploy**, ai được gộp xem mục trên.
- Deploy tay từng hàm (thầy Thịnh quyết 06/12/2026; 22/12/2026 quyết giữ cả khi đã có học sinh thật): thầy Thịnh và
  thầy Thuận được deploy tay **một hàm đang sửa**: `firebase deploy --only functions:<tenHam> --project thi-tren-may`
  (Claude Code chạy khi người dùng bảo; người deploy phải có quyền trên project `thi-tren-may`). Kèm 3 luật:
  (1) nhắn Zalo cho người kia trước khi deploy; (2) **không deploy khi có lớp đang thi**;
  (3) deploy xong vẫn mở PR và gộp: lần gộp sau GitHub deploy theo `main` (`--force`), hàm không có trong `main` bị xoá.
  Hàm mới mà trang gọi tới: deploy hàm trước, gộp PR sau (tránh trang mới lên trước hàm).
- **Claude Code: mỗi lần sửa/thêm hàm** (`functions/src/`, hoặc mã dùng chung mà hàm đóng gói vào), cuối câu trả lời
  ghi sẵn **đủ dòng lệnh**, mỗi hàm bị ảnh hưởng một dòng, để người dùng tự chạy, ví dụ:
  `firebase deploy --only functions:xoaLop --project thi-tren-may`
  (nhiều hàm: `--only functions:moCa,functions:ketThucCa`). Kèm nhắc 3 luật ở trên. Hàm bị bỏ khỏi mã thì nói rõ
  (deploy theo tên không xoá hàm; xoá do GitHub làm khi gộp PR).
- Vẫn cấm: deploy cả bộ (`--only functions` không tên hàm, `firebase deploy` trơn, `npm run deploy:*`), deploy luật
  Firestore tay, `gcloud …` thay đổi project. Không sửa `.github/workflows/`, `firebase.json`, `.firebaserc` khi chưa
  có thầy Thịnh duyệt.
- Muốn thử với Firebase: dùng bộ giả lập trên máy (`npm run gia-lap` + `npm run dev:gia-lap`), project giả
  `demo-thi-tren-may`, không chạm project thật.

## Bí mật và dữ liệu (kho Public)
- Không commit: `.env.local` và mọi `.env*` trừ `.env.example`/`.env.gia-lap`, `functions/.secret.local`,
  tệp khoá tài khoản dịch vụ (JSON), dữ liệu học sinh/giáo viên thật. Dữ liệu thử luôn là tên giả.
- Biến `VITE_*` ra trình duyệt: chỉ đặt cấu hình công khai. Khoá ký vé `KHOA_KY_VE` ở Secret Manager, không ở đâu khác.
- App không dùng project Firebase của GVĐM cho việc gì (kể cả đăng nhập). Dev không xin, không dùng quyền trên project GVĐM.

## Pháp lý (Luật 91/2025, Nghị định 356/2025, Thông tư 89/2026)
- Điều khoản `public/dieu-khoan/`, chính sách `public/chinh-sach-bao-mat/`, cam kết `CAM_KET` trong
  `src/pages/giao-vien/GiaoVienApp.tsx`. Sửa một trong ba thì tăng `PHIEN_BAN_DIEU_KHOAN` (`src/core/constants/dieuKhoan.ts`):
  giáo viên phải đồng ý lại. Bằng chứng đồng ý chỉ hàm `dongYDieuKhoan` ghi (giờ máy chủ, `giaoVien/{uid}.dongY`, `lichSuDongY`).
- Dữ liệu nằm ở Singapore = chuyển dữ liệu cá nhân ra nước ngoài (Điều 20 Luật 91): phải có hồ sơ đánh giá tác động.
  Thêm nơi lưu hay bên thứ ba mới (AI, phân tích, email…) thì sửa chính sách bảo mật và báo thầy Thịnh trước.
- Không thu thêm dữ liệu học sinh hay phụ huynh (không email, SĐT phụ huynh; thầy Thịnh quyết 22/12/2026).
- Kiểm tra định kỳ trên máy tính: Thông tư 89/2026 + Công văn 8709/BGDĐT-QLCL (Phụ lục IV là yêu cầu phần mềm);
  việc app còn thiếu: `docs/ARCHITECTURE.md` mục 10.6.

## Lệnh
| Lệnh | Khi nào |
|---|---|
| `npm install` rồi `npm run cai:ham` | lần đầu, hoặc khi `package.json` đổi |
| `npm run lint` | trước mỗi commit (eslint + dependency-cruiser) |
| `npm test` | trước mỗi commit |
| `npm run build` | **KHÔNG chạy trên máy** (cả Claude Code). GitHub tự chạy build + quét gói khi mở PR (`kiem-tra.yml`); đỏ thì sửa |
| `npm run build:ham` | khi sửa `functions/` hoặc mã hàm dùng chung |
| `npm run test:gia-lap` | khi sửa `firestore.rules` (cần Java) |
| `npm run dev` | xem trang với project thật (cần `.env.local`) |
| `npm run gia-lap` + `npm run dev:gia-lap` | xem trang với bộ giả lập (cần Java) |

## Cấu trúc và luật mã (chi tiết: constitution + ARCHITECTURE)
- `src/core/` dùng chung; `src/features/<việc>/` mỗi việc một thư mục, nhập từ ngoài chỉ qua `index.ts`;
  `src/pages/giao-vien/` (MUI) và `src/pages/hoc-sinh/` (CSS thuần) không nhập lẫn nhau; `functions/src/` là Cloud Functions.
- Trang học sinh: KHÔNG Firebase SDK, KHÔNG MUI (gọi hàm qua `core/services/goiHamHocSinh.ts`). Mã trình duyệt
  KHÔNG nhập `features/cham-diem`, `features/de-thi`, `server.ts` của dạng câu (đáp án không xuống máy học sinh).
  `npm run lint` và `scripts/quet-goi.mjs` chặn tự động; đừng sửa luật chặn để cho qua.
- Dạng câu mới: thêm thư mục trong `src/question-types/` theo `_contract` + một dòng sổ đăng ký; không `switch` theo loại câu.
- Học sinh không chạm Firestore; mọi ghi ca/bài làm đi qua Cloud Functions. Logic quyết định của hàm viết thành
  hàm thuần trong `functions/src/xuLy.ts`, có test trong `xuLy.test.ts`.
- Sửa `firestore.rules`: thêm/sửa test trong `tests/firebase/luat.test.ts`, chạy `npm run test:gia-lap`.
  Mặc định cấm; không mở quyền đọc `dapAn`, `phong`; không thêm trường học sinh ngoài mã HS, họ tên, mã cá nhân.
- Firestore không cho mảng lồng trong mảng. Đổi khuôn dữ liệu chỉ thêm trường, không đổi nghĩa trường cũ.
- Tên biến/hàm tiếng Việt không dấu kiểu camelCase như mã hiện có; chữ trên giao diện tiếng Việt có dấu.
  Không viết chữ "thầy" trong chú thích mã. Mọi lưu/xoá/chốt có hộp xác nhận, không dùng `confirm()`.
- Tính năng mới kèm test; sửa lỗi kèm test tái hiện. Viết ít mã nhất đủ đúng việc.
