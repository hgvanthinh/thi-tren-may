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
1. **Build → Authentication → Get started**. Không cần bật nhà cung cấp nào: giáo viên vào bằng token do hàm `dangNhapGvdm` cấp.
2. Ở **project GVĐM** (không phải project này): Authentication → Settings → **Authorized domains** → thêm tên miền của app, ví dụ `thi-tren-may.pages.dev` (và tên miền riêng sau này). `localhost` đã có sẵn.

## 5. Đăng ký web app, lấy cấu hình công khai
1. Project settings → **Your apps → Web** → đặt tên `web`, không bật Hosting.
2. Chép `apiKey`, `authDomain`, `projectId`, `appId` vào:
   - `.env.local` trên máy (theo `.env.example`) — dev làm được;
   - Cloudflare Pages → dự án `thi-tren-may` → Settings → **Environment variables** (cả Production và Preview).
3. Cấu hình web công khai của GVĐM (`VITE_GVDM_API_KEY`, `VITE_GVDM_AUTH_DOMAIN`, `VITE_GVDM_PROJECT_ID`): thầy điền ở cùng hai chỗ trên. Đây là cấu hình công khai (trang GVĐM đang dùng), đưa dev được.
4. Cloudflare Pages: đặt thêm `NODE_VERSION=22` nếu bản build báo Node cũ.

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

## 7. Quyền cấp token cho hàm đăng nhập
Hàm `dangNhapGvdm` cần quyền ký token:
1. Google Cloud Console → **IAM & Admin → IAM**.
2. Tìm tài khoản `<số-project>-compute@developer.gserviceaccount.com` (tài khoản mặc định của Cloud Functions thế hệ 2).
3. **Edit → Add role → Service Account Token Creator** → Save.

Không tạo, không tải xuống tệp khoá (JSON) của tài khoản dịch vụ nào.

## 8. Đưa luật và hàm lên
Không chạy tay: GitHub tự deploy khi PR được gộp vào `main` (mục 11). Lần đầu: gộp PR có quy trình deploy, hoặc vào tab
**Actions → Deploy Firebase → Run workflow**.
Tham số không bí mật của hàm (`GVDM_PROJECT_ID`, `BAT_APP_CHECK`) nằm trong `functions/.env.thi-tren-may` (được commit).

Chỉ khi khẩn (GitHub hỏng), thầy chạy trên máy: `npm install`, `npm run cai:ham`, `npm run deploy:luat`, `npm run deploy:ham`.

## 9. App Check (trang giáo viên)
1. Vào https://www.google.com/recaptcha/admin → tạo khoá **reCAPTCHA v3**, thêm tên miền app và `localhost`.
2. Firebase Console → **App Check → Apps → web** → đăng ký reCAPTCHA v3 với khoá bí mật vừa tạo.
3. Khoá site (site key) đặt vào `VITE_RECAPTCHA_SITE_KEY` (`.env.local` và Cloudflare Pages).
4. Chạy thử trên máy: App Check → **Manage debug tokens** → thêm một token, đặt vào `VITE_APPCHECK_DEBUG_TOKEN` trong `.env.local` (chỉ có tác dụng ở `npm run dev`, không bao giờ đặt trên Cloudflare).
5. Sau vài ngày, khi bảng App Check thấy hầu hết yêu cầu là "verified": đổi `BAT_APP_CHECK=true` trong `functions/.env.thi-tren-may`, mở PR, gộp (GitHub tự deploy hàm). Từ đây hàm của giáo viên từ chối yêu cầu không có App Check. Hàm của học sinh không bật App Check.

## 10. Cho dev vào làm
- Dev **không cần** quyền deploy: chỉ sửa mã và mở PR; GitHub deploy khi thầy gộp. Cách cài máy dev: `docs/HUONG-DAN-DEV.md`.
- Nếu muốn dev xem nhật ký hàm, dữ liệu thử: mời tài khoản Google của dev vào **chỉ project này** với vai **Viewer**
  (Project settings → Users and permissions). Không mời vào project GVĐM, không mời vào Cloudflare.

## 11. Tự deploy qua GitHub (đã làm 04/12/2026, ghi lại để làm lại khi cần)
Chạy trong Cloud Shell của project (bằng tài khoản chủ project):
1. Bật dịch vụ: Cloud Functions, Cloud Run, Cloud Build, Artifact Registry, Secret Manager, Firestore, Firebase Rules,
   IAM Credentials, STS, Eventarc, Pub/Sub, Compute, Identity Toolkit.
2. Tạo tài khoản dịch vụ `github-deploy` (không tạo tệp khoá), cấp các vai: Firebase Rules Admin, Cloud Datastore Index Admin,
   Cloud Functions Admin, Cloud Run Admin, Service Account User, Secret Manager Admin, Artifact Registry Admin,
   Service Usage Consumer, Firebase Viewer.
3. Tạo Workload Identity Pool `github` + provider OIDC `thi-tren-may-main` (issuer `https://token.actions.githubusercontent.com`),
   điều kiện `assertion.repository=='hgvanthinh/thi-tren-may' && assertion.ref=='refs/heads/main'`.
4. Cho `principalSet://…/workloadIdentityPools/github/attribute.repository/hgvanthinh/thi-tren-may` vai
   Workload Identity User trên `github-deploy`.
5. Tài khoản chạy hàm `<số-project>-compute@developer.gserviceaccount.com`: thêm vai Cloud Build Builder (project)
   và Service Account Token Creator (trên chính nó, mục 7).

Quy trình: `.github/workflows/deploy-firebase.yml` (deploy khi gộp vào `main`), `.github/workflows/kiem-tra.yml` (kiểm mỗi PR).
Đổi tên kho hay chủ kho trên GitHub thì phải sửa điều kiện ở bước 3–4.

**Nên bật thêm trên GitHub** (Settings → Branches → Add rule cho `main`): bắt buộc qua Pull Request và bắt buộc
"Kiem tra" xanh trước khi gộp.

## Kiểm sau khi xong
- Mở trang giáo viên → **Đăng nhập với Google** bằng tài khoản GVĐM → vào được, thấy tên.
- Tạo đề mẫu, dán lớp giả 5 em, mở ca → có mã phòng.
- Mở `thi.html` trên máy khác → nhập mã phòng, chọn tên, nhập mã cá nhân → làm bài, nộp → có biên nhận; trang theo dõi đổi ngay.
- Firebase Console → Functions → Logs: không có lỗi `LOI_MAY_CHU`.
