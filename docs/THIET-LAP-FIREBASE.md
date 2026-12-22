# Thiết lập Firebase lần đầu

Người làm: **thầy Thịnh** (chủ project, chủ thanh toán). Dev chỉ làm các bước có ghi "dev làm được".
Làm một lần. Vùng máy chủ chọn ở bước 3 **không đổi được** sau này.

## 1. Tạo project
1. Vào https://console.firebase.google.com → **Add project**.
2. Tên: `Thi tren may`. Ghi lại **Project ID** Firebase đưa ra (ví dụ `thi-tren-may` hoặc `thi-tren-may-1a2b3`).
3. Tắt Google Analytics (không cần).
4. Nếu Project ID khác `thi-tren-may`: sửa `.firebaserc` cho đúng.

## 2. Gói Blaze và cảnh báo chi phí
1. **Upgrade** lên gói Blaze (Cloud Functions và Secret Manager cần gói này). Dùng tài khoản thanh toán riêng hoặc ít nhất ngân sách riêng, tách khỏi GVĐM.
2. Google Cloud Console → **Billing → Budgets & alerts** → tạo ngân sách cho project này (ví dụ 200.000 đ/tháng), báo qua email ở 50 %, 90 %, 100 %.

## 3. Firestore
1. **Build → Firestore Database → Create database**.
2. Chế độ **Production mode** (luật thật sẽ đưa lên ở bước 8).
3. Location: **asia-southeast1 (Singapore)**. Không đổi được về sau.
4. (Khi có dữ liệu thật) bật **Point-in-time recovery** và lịch sao lưu hằng ngày.

## 4. Authentication
1. **Build → Authentication → Get started** → tab **Sign-in method** → bật **Google** (chọn email hỗ trợ là email chủ project) → Save.
2. Vẫn trong project này: Authentication → Settings → **Authorized domains** → thêm tên miền của app, ví dụ `thi-tren-may.pages.dev` (và tên miền riêng sau này). `localhost` đã có sẵn.
3. Email giáo viên nằm trong danh sách Users của Authentication (chỉ chủ project xem); Firestore không chép email.

## 5. Đăng ký web app, lấy cấu hình công khai
1. Project settings → **Your apps → Web** → đặt tên `web`, không bật Hosting.
2. Chép `apiKey`, `authDomain`, `projectId`, `appId` vào:
   - `.env.local` trên máy (theo `.env.example`) — dev làm được;
   - Cloudflare Pages → dự án `thi-tren-may` → Settings → **Environment variables** (cả Production và Preview).
3. Cloudflare Pages: đặt thêm `NODE_VERSION=22` nếu bản build báo Node cũ.

## 6. Khoá ký vé học sinh (bí mật)
```powershell
npm install -g firebase-tools        # nếu chưa có
firebase login
firebase use <project-id>
firebase functions:secrets:set KHOA_KY_VE
```
Khi được hỏi giá trị, dán một chuỗi ngẫu nhiên 64 ký tự, sinh bằng:
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Không ghi chuỗi này ra đâu khác. Đổi khoá = mọi vé đang dùng hết hiệu lực (học sinh phải vào lại phòng).

## 7. Không tạo tệp khoá
Không tạo, không tải xuống tệp khoá (JSON) của tài khoản dịch vụ nào.
(Bản 0.6 từng cấp vai Service Account Token Creator cho tài khoản chạy hàm để hàm `dangNhapGvdm` ký token; hàm này đã bỏ
nên vai đó không còn cần, gỡ được: IAM → `<số-project>-compute@developer.gserviceaccount.com`.)

## 8. Đưa luật và hàm lên
Không chạy tay: GitHub tự deploy khi PR được gộp vào `main` (mục 11). Lần đầu: gộp PR có quy trình deploy, hoặc vào tab
**Actions → Deploy Firebase → Run workflow**.
Tham số không bí mật của hàm (`BAT_APP_CHECK`) nằm trong `functions/.env.thi-tren-may` (được commit).

Chỉ khi khẩn (GitHub hỏng), thầy chạy trên máy: `npm install`, `npm run cai:ham`, `npm run deploy:luat`, `npm run deploy:ham`.

## 9. App Check (trang giáo viên)
1. Vào https://www.google.com/recaptcha/admin → tạo khoá **reCAPTCHA v3**, thêm tên miền app và `localhost`.
2. Firebase Console → **App Check → Apps → web** → đăng ký reCAPTCHA v3 với khoá bí mật vừa tạo.
3. Khoá site (site key) đặt vào `VITE_RECAPTCHA_SITE_KEY` (`.env.local` và Cloudflare Pages).
4. Chạy thử trên máy: App Check → **Manage debug tokens** → thêm một token, đặt vào `VITE_APPCHECK_DEBUG_TOKEN` trong `.env.local` (chỉ có tác dụng ở `npm run dev`, không bao giờ đặt trên Cloudflare).
5. Sau vài ngày, khi bảng App Check thấy hầu hết yêu cầu là "verified": đổi `BAT_APP_CHECK=true` trong `functions/.env.thi-tren-may`, mở PR, gộp (GitHub tự deploy hàm). Từ đây hàm của giáo viên từ chối yêu cầu không có App Check. Hàm của học sinh không bật App Check.

## 10. Cho dev vào làm
- Dev sửa mã và mở PR; GitHub deploy khi thầy gộp. Dev muốn deploy tay từng hàm (được phép, xem `CLAUDE.md`) thì cần vai
  deploy được hàm (ví dụ Editor). Cách cài máy dev: `docs/HUONG-DAN-DEV.md`.
- Nếu muốn dev xem nhật ký hàm, dữ liệu thử: mời tài khoản Google của dev vào **chỉ project này** với vai **Viewer**
  (Project settings → Users and permissions). Không mời vào project GVĐM, không mời vào Cloudflare.
  Vai Editor cho dev sửa được dữ liệu và cấu hình. Đã có dữ liệu học sinh thật (12/2026): vai nào deploy được hàm thì cũng
  gián tiếp đọc được dữ liệu, nên chỉ cấp khi đang làm chung; tạm dừng làm chung thì gỡ quyền.

## 11. Tự deploy qua GitHub (đã làm 04/12/2026, ghi lại để làm lại khi cần)
Chạy trong Cloud Shell của project (bằng tài khoản chủ project):
1. Bật dịch vụ: Cloud Functions, Cloud Run, Cloud Build, Artifact Registry, Secret Manager, Firestore, Firebase Rules,
   IAM Credentials, STS, Eventarc, Pub/Sub, Compute, Identity Toolkit, Cloud Scheduler.
2. Tạo tài khoản dịch vụ `github-deploy` (không tạo tệp khoá), cấp các vai: Firebase Rules Admin, Cloud Datastore Index Admin,
   Cloud Functions Admin, Cloud Run Admin, Cloud Scheduler Admin (cho hàm hẹn giờ `tuKetThucCa`), Service Account User, Secret Manager Admin, Artifact Registry Admin,
   Service Usage Consumer, Firebase Viewer.
3. Tạo Workload Identity Pool `github` + provider OIDC `thi-tren-may-main` (issuer `https://token.actions.githubusercontent.com`),
   điều kiện `assertion.repository=='hgvanthinh/thi-tren-may' && assertion.ref=='refs/heads/main'`.
4. Cho `principalSet://…/workloadIdentityPools/github/attribute.repository/hgvanthinh/thi-tren-may` vai
   Workload Identity User trên `github-deploy`.
5. Tài khoản chạy hàm `<số-project>-compute@developer.gserviceaccount.com`: thêm vai Cloud Build Builder (project)
   (Service Account Token Creator trên chính nó: không còn cần, xem mục 7).

Quy trình: `.github/workflows/deploy-firebase.yml` (deploy khi gộp vào `main`), `.github/workflows/kiem-tra.yml` (kiểm mỗi PR).
Đổi tên kho hay chủ kho trên GitHub thì phải sửa điều kiện ở bước 3–4.

**Nên bật thêm trên GitHub** (Settings → Branches → Add rule cho `main`): bắt buộc qua Pull Request và bắt buộc
"Kiem tra" xanh trước khi gộp.

## Kiểm sau khi xong
- Mở trang giáo viên (địa chỉ gốc `/`) → **Đăng nhập với Google** → vào được, thấy tên.
- Tạo đề mẫu, dán lớp giả 5 em, mở ca → có mã phòng.
- Mở trang học sinh (`/hs/`) trên máy khác → nhập mã phòng, chọn tên, nhập mã cá nhân → làm bài, nộp → có biên nhận; trang theo dõi đổi ngay.
- Firebase Console → Functions → Logs: không có lỗi `LOI_MAY_CHU`.
