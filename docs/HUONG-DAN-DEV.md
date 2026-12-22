# Hướng dẫn máy dev

Dành cho dev (và Claude Code trên máy dev). Làm một lần ở mục 1, hằng ngày theo mục 2.
Từ 20/12/2026 tạm thời chỉ thầy Thịnh làm trên kho; hướng dẫn này giữ lại để dùng khi làm chung lại.
Luật làm việc đầy đủ: `CLAUDE.md` ở gốc kho.

## 1. Cài máy lần đầu (Windows)

1. **Node.js 24 trở lên**: https://nodejs.org (bản LTS). Kiểm: `node -v`.
2. **Git**: https://git-scm.com. Đặt tên: `git config --global user.name "Tên"`, `git config --global user.email "email"`.
3. **Java** (bộ giả lập Firebase cần): `winget install EclipseAdoptium.Temurin.21.JRE`, mở lại cửa sổ dòng lệnh, kiểm `java -version`.
4. **Firebase CLI** (chạy bộ giả lập): `npm install -g firebase-tools`, kiểm `firebase --version`.
   Không cần `firebase login` để làm việc hằng ngày: bộ giả lập dùng project giả, không cần tài khoản.
5. **GitHub CLI** (mở Pull Request bằng lệnh): `winget install GitHub.cli`, mở lại cửa sổ dòng lệnh, rồi
   `gh auth login` → chọn GitHub.com → HTTPS → đăng nhập bằng trình duyệt. Kiểm: `gh auth status`.
6. **Lấy mã và cài gói**:
   ```powershell
   git clone https://github.com/hgvanthinh/thi-tren-may.git
   cd thi-tren-may
   git switch -c thuan        # nhánh của dev (đã có thì: git switch thuan)
   npm install
   npm run cai:ham
   ```
7. **Cấu hình web** (chỉ khi cần xem trang với project thật): chép `.env.example` thành `.env.local`, xin thầy Thịnh
   các giá trị công khai. `.env.local` không bao giờ commit.
8. **Kiểm máy đã đủ**: `npm run lint`, `npm test`, `npm run build` đều qua; `npm run test:gia-lap` qua (Java + Firebase CLI).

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
**Mở Pull Request (PR) sau khi push:**
```powershell
gh pr view --json url,state   # đã có PR đang mở cho nhánh này chưa?
```
- **Chưa có** (báo "no pull requests found"): tạo PR, mỗi việc một lần:
  ```powershell
  gh pr create --base main --head thuan --title "Nói ngắn việc đã làm" --body "Đã làm gì, đã kiểm gì (lint/test/build), thầy cần xem chỗ nào."
  ```
  Lệnh in ra đường dẫn PR: gửi đường dẫn đó cho thầy Thịnh trên Zalo.
- **Đã có PR đang mở** (`"state":"OPEN"`): không tạo mới. Push thêm vào nhánh `thuan` là PR tự cập nhật.
- Không có `gh`: vào trang kho trên GitHub, bấm dải vàng **Compare & pull request** → **Create pull request**.

GitHub tự chạy "Kiem tra" trên PR: `gh pr checks` để xem. Có dấu đỏ thì xem lỗi, sửa, push lại.
Tạo PR **chưa deploy gì**; chỉ khi thầy Thịnh bấm Merge thì Firebase và Cloudflare mới tự deploy.
Không bao giờ chạy `gh pr merge`: việc gộp là của thầy Thịnh.

**Xem trang khi đang sửa:**
- Với bộ giả lập (khuyên dùng, không chạm dữ liệu thật): cửa sổ 1 `npm run gia-lap`, cửa sổ 2 `npm run dev:gia-lap`.
  Giáo viên `http://localhost:5173/`, học sinh `http://localhost:5173/hs/`, bảng giả lập `http://127.0.0.1:4000`.
- Với project thật: `npm run dev` (cần `.env.local`).

## 3. Sửa từng phần thì kiểm gì

| Sửa | Kiểm thêm | Lên Firebase khi nào |
|---|---|---|
| `firestore.rules` | sửa `tests/firebase/luat.test.ts`, chạy `npm run test:gia-lap` | tự deploy khi PR gộp vào `main` |
| `functions/src/` | logic trong `xuLy.ts` + test `xuLy.test.ts`; `npm run build:ham` | tự deploy khi PR gộp vào `main` |
| `src/question-types/`, `src/features/cham-diem`, `de-thi`, `src/core/` | `npm test`; hàm cũng dùng mã này | hàm tự deploy lại khi gộp |
| Trang (`src/pages/`) | `npm run build` (quét gói học sinh) | Cloudflare Pages tự build khi gộp |

**Deploy đi qua GitHub khi thầy Thịnh gộp PR**
(`.github/workflows/deploy-firebase.yml`). Xem kết quả ở tab **Actions** trên GitHub.

Được deploy tay **đúng một hàm đang sửa** để thử ngay (đã có học sinh thật, nên cẩn thận):
`firebase deploy --only functions:<tenHam> --project thi-tren-may`. Nhắn Zalo trước; **không deploy khi có lớp đang thi**;
xong vẫn mở PR để được gộp (lần gộp sau GitHub xoá hàm nào không có trong `main`). Không deploy cả bộ hàm
(`--only functions` không tên, `npm run deploy:*`) hay luật Firestore.

## 4. Khi gặp lỗi
- `npm run lint` báo `hoc-sinh-khong-firebase-mui`, `front-end-khong-nhap-ma-may-chu`…: mã đang vi phạm luật bảo mật,
  sửa mã chứ không sửa luật. Hỏi thầy Thịnh nếu không rõ.
- `Quét gói KHÔNG ĐẠT`: gói JS học sinh có thứ không được có (mã máy chủ, đáp án mẫu, Firebase, MUI) hoặc có khoá riêng tư.
- `npm run gia-lap` báo thiếu Java: làm lại mục 1.3 (Java).
- Deploy trên GitHub (tab Actions) đỏ: chụp lỗi gửi thầy Thịnh; dev không có quyền và không cần sửa phía Google Cloud.

## 5. Dev được và không được
- Được: sửa mã, chạy mọi lệnh kiểm, chạy bộ giả lập, mở PR.
- Không: push lên `main`, deploy tay cả bộ hàm hay luật Firestore, sửa `.github/workflows/`, `firebase.json`, `.firebaserc`, constitution khi chưa
  có thầy Thịnh duyệt; commit `.env.local`, khoá, dữ liệu thật; xin hay dùng quyền trên project GVĐM.
