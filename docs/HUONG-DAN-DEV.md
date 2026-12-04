# Hướng dẫn máy dev

Dành cho dev (và Claude Code trên máy dev). Làm một lần ở mục 1, hằng ngày theo mục 2.
Luật làm việc đầy đủ: `CLAUDE.md` ở gốc kho.

## 1. Cài máy lần đầu (Windows)

1. **Node.js 24 trở lên**: https://nodejs.org (bản LTS). Kiểm: `node -v`.
2. **Git**: https://git-scm.com. Đặt tên: `git config --global user.name "Tên"`, `git config --global user.email "email"`.
3. **Java** (bộ giả lập Firebase cần): `winget install EclipseAdoptium.Temurin.21.JRE`, mở lại cửa sổ dòng lệnh, kiểm `java -version`.
4. **Firebase CLI** (chạy bộ giả lập): `npm install -g firebase-tools`, kiểm `firebase --version`.
   Không cần `firebase login` để làm việc hằng ngày: bộ giả lập dùng project giả, không cần tài khoản.
5. **Lấy mã và cài gói**:
   ```powershell
   git clone https://github.com/hgvanthinh/thi-tren-may.git
   cd thi-tren-may
   git switch -c thuan        # nhánh của dev (đã có thì: git switch thuan)
   npm install
   npm run cai:ham
   ```
6. **Cấu hình web** (chỉ khi cần xem trang với project thật): chép `.env.example` thành `.env.local`, xin thầy Thịnh
   các giá trị công khai. `.env.local` không bao giờ commit.
7. **Kiểm máy đã đủ**: `npm run lint`, `npm test`, `npm run build` đều qua; `npm run test:gia-lap` qua (Java + Firebase CLI).

## 2. Làm việc hằng ngày

```powershell
git switch thuan
git pull origin main          # lấy bản mới nhất đã gộp
# ... sửa mã ...
npm run lint
npm test
npm run build                 # trước khi mở PR
git add <tệp>
git commit -m "Nói ngắn đã làm gì"
git push origin thuan
```
Rồi mở Pull Request từ `thuan` vào `main` trên GitHub, báo thầy Thịnh trên Zalo. GitHub tự chạy "Kiem tra";
có dấu đỏ thì bấm vào xem lỗi, sửa, push lại.

**Xem trang khi đang sửa:**
- Với bộ giả lập (khuyên dùng, không chạm dữ liệu thật): cửa sổ 1 `npm run gia-lap`, cửa sổ 2 `npm run dev:gia-lap`.
  Giáo viên `http://localhost:5173/`, học sinh `http://localhost:5173/thi.html`, bảng giả lập `http://127.0.0.1:4000`.
- Với project thật: `npm run dev` (cần `.env.local`).

## 3. Sửa từng phần thì kiểm gì

| Sửa | Kiểm thêm | Lên Firebase khi nào |
|---|---|---|
| `firestore.rules` | sửa `tests/firebase/luat.test.ts`, chạy `npm run test:gia-lap` | tự deploy khi PR gộp vào `main` |
| `functions/src/` | logic trong `xuLy.ts` + test `xuLy.test.ts`; `npm run build:ham` | tự deploy khi PR gộp vào `main` |
| `src/question-types/`, `src/features/cham-diem`, `de-thi`, `src/core/` | `npm test`; hàm cũng dùng mã này | hàm tự deploy lại khi gộp |
| Trang (`src/pages/`) | `npm run build` (quét gói học sinh) | Cloudflare Pages tự build khi gộp |

**Không bao giờ chạy `firebase deploy` hay `npm run deploy:*`.** Deploy chỉ đi qua GitHub khi thầy Thịnh gộp PR
(`.github/workflows/deploy-firebase.yml`). Xem kết quả ở tab **Actions** trên GitHub.

## 4. Khi gặp lỗi
- `npm run lint` báo `hoc-sinh-khong-firebase-mui`, `front-end-khong-nhap-ma-may-chu`…: mã đang vi phạm luật bảo mật,
  sửa mã chứ không sửa luật. Hỏi thầy Thịnh nếu không rõ.
- `Quét gói KHÔNG ĐẠT`: gói JS học sinh có thứ không được có (mã máy chủ, đáp án mẫu, Firebase, MUI) hoặc có khoá riêng tư.
- `npm run gia-lap` báo thiếu Java: làm lại mục 1.3.
- Deploy trên GitHub (tab Actions) đỏ: chụp lỗi gửi thầy Thịnh; dev không có quyền và không cần sửa phía Google Cloud.

## 5. Dev được và không được
- Được: sửa mã, chạy mọi lệnh kiểm, chạy bộ giả lập, mở PR.
- Không: push lên `main`, deploy tay, sửa `.github/workflows/`, `firebase.json`, `.firebaserc`, constitution khi chưa
  có thầy Thịnh duyệt; commit `.env.local`, khoá, dữ liệu thật; xin hay dùng quyền trên project GVĐM.
