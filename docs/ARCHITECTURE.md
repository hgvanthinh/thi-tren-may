# ARCHITECTURE.md · Thi trên máy

Bản 0.6.2 · 22/12/2026 · sửa theo quyết định của thầy Thịnh (bản 0.6.1: Ma Văn Thuận)
Đổi so với 0.6.1: có điều khoản sử dụng và chính sách bảo mật riêng (`public/dieu-khoan/`, `public/chinh-sach-bao-mat/`), giáo viên đồng ý theo phiên bản, hàm `dongYDieuKhoan` ghi bằng chứng; ghi kết quả tra cứu pháp lý (mục 10.5, 10.6); đã có giáo viên, học sinh thật. Từ 20/12/2026 tạm thời chỉ thầy Thịnh làm trên kho.
Đổi so với 0.6 (thầy Thịnh quyết định): giáo viên đăng nhập Google bằng Firebase Auth của chính project "Thi trên máy", không còn đi qua project GVĐM (bỏ hàm `dangNhapGvdm`, bỏ app Firebase thứ hai, bỏ biến `VITE_GVDM_*`). Bản thử miễn phí, chưa có thanh toán (sớm nhất sau 01/02/2027).
Đổi so với 0.5 (thầy Thịnh quyết định chuyển sang Firebase): máy chủ là Firebase project riêng "Thi trên máy" (Firestore + Cloud Functions thế hệ 2, vùng `asia-southeast1`), không còn Supabase/Postgres; đăng nhập giáo viên bằng tài khoản Google của Giáo viên Đổi mới; trang giáo viên dùng MUI (màu GVĐM) và App Check; thư mục `core/` + `features/` + `pages/` như GVĐM; chấm ngay lúc nộp, bỏ hàng đợi; giáo viên theo dõi bằng `onSnapshot`. Bản cũ: xem lịch sử Git.
Đổi so với 0.4 (đã thống nhất với thầy Thịnh): front-end là trang tĩnh Vite + React + TypeScript, không Next.js chạy máy chủ; mọi xử lý ở Supabase (Postgres + RPC + Edge Functions); sau đặt trên Cloudflare Pages + R2, không Vercel. Ghi thêm các quyết định khi dựng khung (mục 14). Đặc tả nghiệp vụ vòng đầu: `specs/001-vong-thi-toi-thieu/spec.md`.
Đổi so với 0.3: thêm mục 8b (chống gian lận, mạng chập chờn) theo góp ý của thầy Thịnh.
Đổi so với 0.2: viết lại mục 10 (ai chạm CSDL qua cửa nào, cái gì được xuống trình duyệt, kiểm bảo mật tự động), thêm mục 10b (giữ mã gọn).
Đổi so với 0.1: tách mỗi dạng câu thành một thư mục riêng theo một khuôn chung (góp ý của thầy Thịnh), tách ngữ liệu nghe/đọc khỏi dạng câu.
Trạng thái (22/12/2026): **đã chạy thật** trên project Firebase `thi-tren-may`, đã có giáo viên và học sinh thật dùng (12/2026); 20–22/12/2026 tạm đóng trang để làm phần pháp lý rồi mở lại. Chưa thử tải (mục 9).

## 0. Nói thẳng trước

- Bản trong video chỉ là một file HTML. Dữ liệu là dữ liệu giả, lưu trong trình duyệt (localStorage), không có máy chủ nào. Bản đó chỉ để thống nhất giao diện và các bước bấm, **không chứng minh được gì về khả năng chịu tải**.
- Tài liệu này mô tả hệ thống thật sẽ xây. Trọng tâm là những chỗ dễ vỡ khi hàng nghìn học sinh vào cùng lúc, và cách thử tải **trước** khi cho bất kỳ trường nào dùng.
- Các con số tải ở dưới là ước tính để thiết kế. Chỉ tin được sau khi chạy thử tải (mục 9).

## 1. Phạm vi

**Làm:**
- Giáo viên đăng nhập Google, không đăng ký riêng.
- Kéo đề từ GVĐM, chỉ một chiều.
- Nhập lớp từ file Excel xuất của CSDL ngành.
- Mở ca thi, theo dõi phòng thi, chấm điểm, xuất Excel theo mẫu (CSDL ngành, vnEdu, SMAS).
- Học sinh làm bài trên máy tính, từ Chrome 109 trở lên (máy Windows 7 trong phòng máy trường).

**Không làm (đã chốt):**
- Gửi điểm ngược về GVĐM.
- Chế độ mạng nội bộ.
- App điện thoại.
- Giám sát bằng camera.

## 2. Mục tiêu tải

| Mốc | Học sinh làm bài cùng lúc | Vào phòng | Nộp bài |
|---|---|---|---|
| Thử nghiệm (giữa kì II/2027) | 500 | 500 HS trong 2 phút | 500 HS trong 1 phút |
| Năm đầu | 5.000 | 5.000 HS trong 2 phút | 5.000 HS trong 2 phút |
| Trần thiết kế (chỉ nâng cỡ máy, không viết lại) | 20.000 | 20.000 HS trong 3 phút | 20.000 HS trong 3 phút |

**Giả định:** ca thi dồn vào đầu tiết (7h00, 7h45, 13h30...), nhiều trường trong một huyện thi cùng giờ.

Quy đổi số yêu cầu gửi lên máy chủ, ở mốc 5.000 HS (ước tính):

| Việc | Cách tính | Số yêu cầu/giây |
|---|---|---|
| Vào phòng | 5.000 HS / 120 giây (trang, đề, file nghe đi qua CDN, không tính) | khoảng 40, đỉnh khoảng 120 |
| Lưu bài | mỗi máy gửi 1 gói mỗi 20 giây | khoảng 250 |
| Nộp bài | 5.000 HS, rải ngẫu nhiên trong 2 phút | khoảng 40, đỉnh khoảng 150 |
| Giáo viên theo dõi | 150 phòng, mỗi phòng hỏi 1 lần mỗi 10 giây | khoảng 15 |

Ở mốc 5.000 HS, máy chủ nhận khoảng 300–400 yêu cầu/giây, hầu hết là ghi nhỏ. Ở mốc 20.000 HS là khoảng 1.200–1.500 yêu cầu/giây.

## 3. Sơ đồ tổng thể

```
  Máy học sinh (Chrome 109+)                 Máy giáo viên
        │ trang + file nghe                         │ trang giáo viên (MUI)
        ▼                                           ▼
  ┌──────────── Cloudflare Pages (CDN) ────────────┐
  │ /hs/ học sinh (không Firebase SDK) · / GV      │
  └────────────────────────────────────────────────┘
        │ 3 hàm nóng (fetch thuần):                 │ Firebase SDK + App Check
        │ vaoPhong (kèm đề) · luuBai · nopBai       │ đọc dữ liệu của mình (luật Firestore),
        ▼                                           │ onSnapshot ca + bài làm; ghi qua hàm
  ┌──── Cloud Functions (asia-southeast1) ────┐     ▼
  │ học sinh: vé HMAC, giao dịch Firestore    │◄── moCa · moKhoa · ketThucCa · chamCa · themDapAn · xoaLop · tuKetThucCa (hẹn giờ)
  │ giáo viên: kiểm chủ, đóng băng, chấm      │     (đăng nhập Google: Firebase Auth của chính project)
  └──────────────┬────────────────────────────┘
                 ▼
     Firestore (project riêng "Thi trên máy") ── PITR + sao lưu theo lịch
                 ▲
     Đồng bộ đề từ GVĐM (kéo về, một chiều, vòng sau)
```

**Nguyên tắc:**
1. Phần nặng (trang, đề, file nghe) phục vụ từ CDN.
2. Máy chủ chỉ nhận 3 lệnh nhỏ.
3. Mỗi học sinh chỉ ghi vào đúng một tài liệu của mình (`baiLam/{caId}_{hsId}`).
4. Học sinh không chạm Firestore trực tiếp; trang học sinh không tải Firebase SDK.

## 4. Công nghệ

| Phần | Chọn | Lý do |
|---|---|---|
| Giao diện | Vite + React + TypeScript, build ra trang tĩnh với hai lối vào: `index.html` ở gốc (giáo viên, trang chủ; có nút sang trang học sinh), `hs/index.html` (học sinh, địa chỉ `/hs/`). `public/_redirects` chuyển địa chỉ cũ `/thi.html` sang `/hs/`; `public/gv/index.html` chuyển địa chỉ cũ `/gv/` về `/` (giữ `?tu=gvdm`). Đặt trên Cloudflare Pages. | Không trang nào cần máy chủ dựng; CDN chịu được đông người; Cloudflare không tính tiền theo lượt như Vercel. |
| Cơ sở dữ liệu và xử lý | Firebase project riêng "Thi trên máy" (chủ: thầy Thịnh): Firestore + Cloud Functions thế hệ 2 (Node 24), vùng `asia-southeast1`. Luật Firestore cho phần giáo viên đọc/ghi dữ liệu của mình; mọi việc ghi ca/bài làm qua hàm (Admin SDK, giao dịch). File nghe trên R2. | Cùng hệ với GVĐM (một người vận hành quen sẵn), tự co giãn khi ghi nhiều, không phải lo bộ gộp kết nối. Tách project để lỗi hay tải của app này không chạm GVĐM. |
| Đăng nhập giáo viên | Google bằng Firebase Auth của chính project Thi trên máy (`signInWithPopup`). Không đăng ký riêng. Tên hiển thị lấy từ tài khoản Google; email chỉ nằm trong Firebase Auth, Firestore không chép email/SĐT. | Đơn giản, không phụ thuộc project nào khác; chủ project (thầy Thịnh) quản lý danh sách tài khoản. |
| Giao diện giáo viên | MUI 7 (cùng bản chính với GVĐM, màu `#667eea → #764ba2`), Firebase JS SDK, App Check (reCAPTCHA v3). | Giáo viên thấy quen như GVĐM; App Check chặn script gọi thẳng hàm. |
| Giao diện học sinh | React + CSS thuần, KHÔNG MUI, KHÔNG Firebase SDK; gọi 3 hàm bằng `fetch` theo giao thức callable. | Máy phòng máy yếu (Chrome 109): gói JS học sinh nhỏ (~22 KB + React). |
| Đăng nhập học sinh | Không có tài khoản. Nhập mã phòng, chọn tên, nhập mã cá nhân 4 số. Máy chủ cấp vé ký số ngắn hạn. | Hợp học sinh THCS vùng cao. |
| Chấm điểm | Ở máy chủ, ngay trong hàm `nopBai` (đáp án của ca giữ trong bộ nhớ phiên bản hàm). Chấm lỗi thì bài vẫn nộp, giáo viên bấm "Chấm lại". | Đáp án không bao giờ xuống máy học sinh; không cần hàng đợi. |
| Theo dõi lỗi | Sentry, đo thời gian phản hồi, cảnh báo qua Zalo/Telegram. | Chỉ một người vận hành, nên lỗi phải tự báo. |

**Đã chốt Firestore** (bản 0.6). Cái giá phải trả:
- Trả tiền theo lượt đọc/ghi: mỗi học sinh ~135 lần ghi/45 phút (lưu 20 giây/lần) + vài lần đọc trong giao dịch. Ước tính chi phí sau thử tải.
- Thống kê, báo cáo tính trên máy giáo viên hoặc trong hàm (không có SQL). Báo cáo lớn làm ở vòng sau.
- Firestore không cho mảng lồng trong mảng: khuôn đề/bài làm của dạng câu mới phải tránh `[[...]]`.

## 5. Tổ chức mã nguồn

Theo module: mỗi tính năng một thư mục, `index.ts` là cửa vào duy nhất.

### 5.1 Dạng câu là "tính năng" riêng

**Vấn đề của bản 0.1:** mỗi dạng câu (trắc nghiệm, đúng/sai, trả lời ngắn) bị rải ở 5 module: `de-thi`, `lam-bai`, `cham-diem`, `xuat-excel`, `dong-bo-gvdm`. Thêm một dạng mới (kéo thả, ghép cặp, tự luận) thì phải sửa cả 5 module, dễ sót.

**Bản 0.2:** mỗi dạng câu là một thư mục, viết theo cùng một khuôn. Các module lõi không biết có những dạng câu nào. Chúng chỉ hỏi qua sổ đăng ký (registry) và không bao giờ viết `switch (loai_cau)`.

```
question-types/
  _contract/
    types.ts          khuôn chung mọi dạng câu phải theo
    contract.test.ts  bộ kiểm tra chung, chạy lần lượt cho từng dạng
  registry.client.ts  danh sách dạng câu phía học sinh (chỉ nhập client.ts + shared.ts)
  registry.server.ts  danh sách dạng câu phía máy chủ
  trac-nghiem/
  dung-sai/
  tra-loi-ngan/
    shared.ts   khuôn dữ liệu bản học sinh và câu trả lời (không có đáp án), xáo thứ tự theo hạt giống
    client.ts   hiển thị cho học sinh, nhận câu trả lời
    server.ts   tách đáp án khi đóng băng đề, chuẩn hoá, chấm điểm   ← chỉ máy chủ nhập
    import.ts   chuyển từ GVĐM / Word / Excel
    export.ts   cột Excel, trang in đề giấy dự phòng
    *.test.ts   bảng ví dụ chấm riêng của dạng này
```

**Khuôn chung** (mô tả, chưa phải mã):

| Phần | File | Việc | Chạy ở |
|---|---|---|---|
| `id`, `version` | shared | Tên dạng câu và số phiên bản khuôn dữ liệu. | cả hai |
| `publicSchema`, `answerSchema` | shared | Kiểm dữ liệu đề phía học sinh và câu trả lời gửi lên. Máy chủ từ chối gói sai khuôn. | cả hai |
| `shuffle(public, seed)` | shared | Xáo phương án theo hạt giống của từng học sinh. Câu trả lời luôn gửi theo thứ tự gốc. | cả hai |
| `render`, `isAnswered`, `isPartial` | client | Hiển thị, nhận trả lời, báo "chưa làm" hoặc "làm dở" khi nộp. | máy học sinh |
| `split(content)` | server | Tách đề gốc thành bản học sinh và bản đáp án khi đóng băng đề. | máy chủ |
| `grade(answer, key, accepted)` | server | Trả về điểm, điểm tối đa, chi tiết từng ý. | máy chủ |
| `tuGvdm`, `tuWord` | import | Chuyển câu từ nguồn ngoài (GVĐM; file Word do `features/nhap-word` tách thành khối câu); trả lý do khi không chuyển được, hoặc cảnh báo khi thiếu đáp án. Sổ `registry.import.ts`, không nhập `server.ts`. | trang giáo viên |
| `excelColumns`, `printView` | export | Cột Excel kết quả, bản in đề giấy. | máy chủ |

**Bộ kiểm tra chung** chạy cho mọi dạng câu, kể cả dạng thêm sau này:
- `split()` xong thì bản học sinh không còn chứa bất kỳ giá trị nào của đáp án.
- Bỏ trống thì được 0 điểm. Chấm hai lần ra cùng kết quả. Điểm không vượt điểm tối đa.
- Xáo theo cùng một hạt giống thì ra cùng một thứ tự. Đổi về thứ tự gốc rồi chấm thì đúng.
- Câu trả lời sai khuôn (quá dài, sai kiểu) bị từ chối, không làm hỏng việc chấm.

**Thêm dạng câu mới** chỉ là thêm một thư mục và một dòng vào hai sổ đăng ký. Các module lõi không phải sửa.

**Câu làm ngoài phần mềm thi** (dạng `tu-luan`, cờ `ngoaiMay: true` trong shared; danh sách `DANG_NGOAI_MAY` ở `core/utils/tinhChatDe.ts`):
câu tự luận / thực hành, `noi_lam` là `giay` (giấy kiểm tra) hoặc `may_tinh` (máy tính, phần mềm khác). Khi đóng băng đề, câu này chỉ vào bản học sinh,
không vào bản đáp án, `ds_cau` hay `diem_toi_da`; điểm của nó cộng vào `diem_ngoai_may` (ghi vào ca thành `diemNgoaiMay`). Học sinh thấy các câu này
ở cuối bài và trên biên nhận sau khi nộp, kèm ghi chú nổi bật. Máy chỉ chấm phần trên máy; khi `diemNgoaiMay > 0`, trang Kết quả và Excel không quy
thang 10 mà để cột cho giáo viên ghi điểm phần ngoài máy. Đề phải còn ít nhất một câu làm trên máy (`DE_LOI:khong_cau_may`).

### 5.2 Ngữ liệu nghe và đọc tách khỏi dạng câu

"Nghe" không phải dạng câu. Câu nghe vẫn là trắc nghiệm hoặc đúng/sai, chỉ gắn thêm file nghe. Vì vậy em tách riêng phần ngữ liệu:

```
stimuli/
  audio/     giới hạn số lần nghe, tải trước, thanh tiến trình
  passage/   đoạn văn đọc hiểu dùng chung cho một nhóm câu
```

Một đề là danh sách **nhóm câu**: một ngữ liệu (có thể không có) cùng nhiều câu thuộc các dạng bất kỳ. Thêm dạng ngữ liệu mới (ảnh, video) cũng chỉ thêm một thư mục, như dạng câu.

**Hình trong đề** (20/12/2026): nằm ngay trong chữ (câu hỏi, phương án, ý, đoạn đọc) dạng `<img src="…" width height>`, như công thức MathML. Chỉ nhận ảnh ở Firebase Storage `anh/{uid}/{tên ngẫu nhiên}.{đuôi}` (kiểm trong `core/utils/congThuc.ts`, không dùng innerHTML). Lúc soạn (dán Ctrl+V, nút 🖼, nhập Word, cắt) hình chỉ nằm trên máy giáo viên (IndexedDB, `src="tam:…"`, chỉ trang soạn vẽ được); bấm Lưu đề mới tải những hình còn trong đề lên (`features/kho-de/anh.ts`); học sinh xem qua đường dẫn có token, không cần đăng nhập, không cần Firebase SDK. Luật: `storage.rules` (giáo viên chỉ tạo hình trong thư mục của mình, tối đa 2 MB, không sửa/xoá). Dọn rác: hàm hẹn giờ `donAnh` chạy 2:30 sáng mỗi ngày, xoá hình đã tải quá 1 ngày mà không còn đề nào (`giaoVien/{uid}/de`) hay đề đóng băng nào (`deDongBang`, tức ca thi) trỏ tới: đề nhập Word bỏ ngang, đề đã xoá, ca đã xoá cùng lớp.

### 5.3 Toàn bộ cây thư mục

```
thi-tren-may/
  index.html, hs/index.html lối vào giáo viên (/) / học sinh (/hs/) (Vite, trang tĩnh)
  firebase.json, .firebaserc, firestore.rules, firestore.indexes.json
  src/
   core/
    constants/         hằng số (chu kỳ lưu, số lần sai mã, vùng máy chủ...), đề mẫu
    types/             khuôn đề (deThi), tài liệu Firestore (firestore), hợp đồng gọi hàm (api)
    utils/             mã lỗi → câu tiếng Việt, quy điểm
    services/          firebase.ts (CHỈ trang giáo viên), goiHamHocSinh.ts (fetch thuần cho học sinh)
   features/           mỗi việc một thư mục, index.ts là cửa; không biết dạng câu cụ thể nào
    dang-nhap/         đăng nhập Google (Firebase Auth của project này)
    kho-de/            đề của giáo viên
    nhan-gvdm/         nhận lớp / bộ câu GVĐM gửi sang qua postMessage (kiểm origin + zod), chuyển bằng import.ts của từng dạng
                       hai chiều: GVĐM mở tab thi (?tu=gvdm, chờ san-sang) hoặc tab thi mở GVĐM (moGvdm, cửa sổ tên gvdm-tu-thi) rồi
                       GVĐM gửi ngược về; tên cửa sổ trùng với TEN_TAB_TU_THI bên GVĐM. Trường tuỳ chọn diem/coCongThuc/de.tuLuan không tăng phienBan
    nhap-word/         đọc .docx (document.xml; file GVĐM: khối HTML altChunk qua docHtml) rồi tachDe tách câu, phương án, đáp án
    lop-hoc/           đọc danh sách dán từ Excel ngay trên máy, sinh mã cá nhân, lưu một lần ghi
    ca-thi/            đọc ca/bài làm, onSnapshot; gọi hàm mở ca, mở khoá, kết thúc, chấm
    de-thi/            đóng băng đề; gọi split() của từng dạng (chỉ Cloud Functions nhập)
    cham-diem/         chấm; gọi grade() của từng dạng (chỉ Cloud Functions nhập)
    lam-bai/           phía học sinh: IndexedDB, gửi lại, đồng hồ; gọi client.ts
    theo-doi/          ghép danh sách lớp với bài làm, trạng thái ghế
    xuat-excel/        bảng điểm ra .xlsx ngay trên máy giáo viên (fflate nén); cả lớp ra .zip, mỗi ca một tệp
    bao-mat/           phía học sinh: mã máy, ghi rời màn hình, chặn sao chép
   pages/
    giao-vien/         MUI: de · lop · ca-thi · theo-doi · ket-qua   (sau thêm tong-quan · ket-noi)
    hoc-sinh/          CSS thuần: vao-thi · lam-bai · bien-nhan
   question-types/     xem 5.1
   stimuli/            xem 5.2
  functions/           Cloud Functions (package riêng: firebase-admin, firebase-functions)
    src/               index · nen (khởi tạo, bọc lỗi) · hocSinh · giaoVien · ve (vé HMAC) · xuLy (logic thuần, có test)
    lib/index.js       gói sinh bởi scripts/dong-goi-ham.mjs (esbuild), kèm mã dùng chung trong src/; không commit
  tests/
    firebase/          luật Firestore trên trình giả lập (npm run test:gia-lap, cần Java)
    quy-tac/           luật chặn, gói hàm
    e2e/               Playwright, chạy trên Chrome 109 (vòng sau)
    load/              k6: kịch bản A (vòng sau: B–E)
```

### 5.4 Luật chặn (chạy tự động mỗi lần build)

1. Mọi mã chạy trên trình duyệt (cả trang giáo viên lẫn học sinh) **không được nhập** bất kỳ `server.ts` nào, cũng như `registry.server.ts`, `features/cham-diem`, `features/de-thi`. Chỉ `functions/src` được nhập. Công cụ dependency-cruiser chặn, sai thì lint hỏng.
2. Chốt thứ hai: sau khi build, quét gói JavaScript của học sinh. Hễ thấy tên hàm `split`/`grade`, một đáp án mẫu cài sẵn trong đề thử, hay dấu hiệu Firebase SDK/MUI thì build hỏng. Quét mọi gói (kể cả `functions/lib`) tìm khoá riêng tư.
4. Trang học sinh không được đi tới (kể cả gián tiếp) Firebase SDK, MUI, `core/services/firebase.ts`; hai trang giáo viên/học sinh không nhập lẫn nhau.
3. Module lõi không được nhập thẳng một dạng câu cụ thể. Chỉ được đi qua sổ đăng ký.

## 6. Tổ chức dữ liệu

Tên bộ sưu tập (collection) nằm một chỗ: `BST` trong `src/core/types/firestore.ts`. Giờ do hàm ghi lưu dạng số mili giây.

| Đường dẫn | Một tài liệu là | Trường chính | Ai ghi / ai đọc |
|---|---|---|---|
| `giaoVien/{uid}` | 1 giáo viên | `dongY` (phiên bản điều khoản + giờ máy chủ); vòng sau: trường, gói (không email, SĐT; tên lấy từ tài khoản Google) | chủ đọc; chỉ sửa trường `truong`; `dongY` chỉ hàm `dongYDieuKhoan` ghi |
| `giaoVien/{uid}/lichSuDongY/{id}` | 1 lần đồng ý điều khoản | phiên bản, giờ máy chủ | CHỈ hàm (bằng chứng; không luật nào mở) |
| `giaoVien/{uid}/lop/{lopId}` | 1 lớp trong 1 năm học | tên, năm học, số HS | chủ đọc/ghi (luật kiểm khuôn) |
| `.../lop/{lopId}/hocSinh/{hsId}` | 1 học sinh | mã HS, họ tên, mã cá nhân 4 số (lớp là đường dẫn cha) | chủ đọc/ghi; luật chỉ cho đúng 3 trường này |
| `giaoVien/{uid}/de/{deId}` | 1 đề | tên, nguồn (mẫu/gvdm/word), nội dung (`nhom`; tuỳ chọn `tieuDe` và `nhom[].ten` để trình bày như đề giấy, đóng băng đề bỏ qua) | chủ đọc/ghi |
| `deDongBang/{snapId}` | 1 đề đã đóng băng | bản học sinh, danh sách câu, điểm tối đa, mã băm | hàm ghi; chủ đọc. Không đổi sau khi tạo |
| `dapAn/{snapId}` | bản đáp án của 1 đề đóng băng | bản đáp án | CHỈ hàm (không luật nào mở) |
| `caThi/{caId}` | 1 ca thi | gvId, đề, lớp, mã phòng, bắt đầu, số phút vào muộn, hạn nộp cuối của ca, cài đặt, trạng thái, cách viết được chấp nhận | hàm ghi; chủ đọc. Không có bộ đếm (mục 8, dòng 4) |
| `phong/{maPhong}` | 1 mã phòng đang dùng | caId, hết hạn | CHỈ hàm; tạo trong cùng giao dịch mở ca nên mã phòng không trùng |
| `baiLam/{caId}_{hsId}` | 1 học sinh trong 1 ca | máy, đời vé, hạt giống, hạn nộp, bài làm (`{q12: {type, v, a}}`), `rev`, trạng thái, số lần sai mã/rời màn hình, biên nhận, điểm, chi tiết chấm | hàm ghi (giao dịch); chủ đọc. Mã tài liệu ghép nên (ca, học sinh) không trùng |
| `baiLam/{id}/suKien/{id}` | 1 sự việc | rời màn hình, mất mạng, mở khoá, đổi máy, sai mã | hàm ghi (chỉ thêm); chủ đọc |

**Chỉ mục:** `caThi(gvId, taoLuc desc)`; tắt chỉ mục trên các trường bản đồ lớn (bài làm, chi tiết, bản đề, đáp án) để ghi rẻ và nhanh (`firestore.indexes.json`).

**Phiên bản dạng câu:** khi khuôn của một dạng câu đổi, bài đã làm vẫn được chấm bằng đúng phiên bản `v` đã ghi trong đề đóng băng. Muốn vậy, `server.ts` phải giữ được cách chấm của các phiên bản cũ còn trong năm học.

**Giữ và xoá:**
- Dữ liệu học sinh và bài làm tự xoá sau năm học (mặc định 31/05; dự kiến dùng TTL của Firestore; **chưa làm**, vướng thời hạn lưu 2 năm, xem mục 12). Giáo viên được nhắc xuất Excel trước khi xoá (hộp xoá lớp có nút tải .zip bảng điểm mọi ca của lớp; trang Kết quả có nút Xuất Excel từng ca). Vòng này luật cấm xoá ở mọi chỗ, trừ lớp, học sinh và đề (giáo viên xoá đề của mình; ca đã mở giữ bản đề đóng băng riêng nên không ảnh hưởng): giáo viên xoá lớp của mình qua hàm `xoaLop`, hàm xoá luôn mọi ca thi của lớp (bài làm, sự kiện, đề đóng băng, đáp án, giữ chỗ mã phòng) rồi mới xoá học sinh và lớp; lớp còn ca đang mở (chưa quá hạn + ân hạn) thì chặn.
- Dữ liệu học sinh không bao giờ nằm trong mã nguồn hay trên GitHub.

## 7. Bốn luồng nóng

### 7.1 Mở ca (làm trước giờ thi)

1. Giáo viên chọn đề.
2. Hàm `moCa` đóng băng đề. Mỗi câu được tách bằng `split()` của dạng câu đó thành hai bản:
   - bản học sinh lưu ở `deDongBang` (kèm mã băm);
   - bản đáp án chỉ nằm ở `dapAn` (không luật nào mở).
   Cùng giao dịch: tạo ca và giữ mã phòng (`phong/{maPhong}`, thử lại nếu trùng).
3. File nghe được nén MP3 mono 32–48 kbps. 5 phút nghe nặng khoảng 1,2–1,8 MB.
4. Ca thi được hẹn giờ trước. Nhờ vậy máy chủ biết trước giờ đó có bao nhiêu học sinh để nâng cỡ máy. Một khung giờ vượt sức chịu thì báo giáo viên khi hẹn.

### 7.2 Vào phòng

1. Học sinh mở link ca thi dạng ngắn `/<mã phòng>` (quét QR trên trang Theo dõi, hoặc gõ; script đầu `index.html` chuyển sang `/hs/#<mã phòng>`), hoặc `/hs/` rồi nhập mã phòng 6 số. Có mã phòng là trang hiện ngay **lớp, bài thi, giờ bắt đầu ca** (`vaoPhong` bước `phong`, đọc `tenLop`/`tenDe` lưu trong ca lúc mở; mã phòng sai báo ngay). Học sinh nhập **số báo danh** (SBD). Máy chủ trả đúng **một họ tên** của SBD đó để học sinh xác nhận; không còn danh sách tên cả lớp. SBD là trường `maHs`, dạng tiền tố 2–4 chữ/số + 3 chữ số (mặc định `HS001`, giáo viên đổi tiền tố ở hộp Tạo/Sửa lớp; lớp cũ có thể là `01`, `02`…), chỉ cần duy nhất trong lớp (link/mã phòng đã xác định lớp), nên hàng trăm trường dùng chung không đụng nhau.
2. Học sinh bấm "Đúng là em, vào thi". Không có mã chung của ca (thầy Thịnh quyết 18/12/2026 bỏ PIN ca / mật khẩu phòng cho gọn; trường `pinCa` của ca cũ để nguyên, không dùng). Hàm `vaoPhong` chạy một giao dịch trên `baiLam/{caId}_{hsId}`:
   - tên đã có máy khác giữ → báo "đang thi ở máy khác", giáo viên mở khoá;
   - bài đang khoá (rời màn hình quá số lần) → báo khoá, giáo viên mở;
   - thành công → trả vé HMAC (bài, hạn vé, máy, đời vé), hạn nộp, giờ máy chủ.
   - **Giờ tính riêng từng em** (thầy Thịnh quyết 20/12/2026): lần vào đầu tiên đặt hạn nộp của bài = lúc vào + thời lượng, không quá hạn ca. Giáo viên chọn "cho vào muộn tối đa" khi mở ca (0/5/10/15 phút, trường `vaoMuonPhut` của ca); hạn ca = bắt đầu + thời lượng + số phút vào muộn. Em vào muộn hơn mức đó vẫn được vào, làm đến hết ca. Vào lại (đổi máy, mở khoá) giữ hạn cũ. Ca cũ không có `vaoMuonPhut`: như trước, cả lớp chung một hạn.
   - Rủi ro đã chấp nhận: SBD dễ đoán, nên ai có link ca thi (kể cả ngoài phòng) là vào được tên một bạn chưa vào. Lớp rào: máy đầu tiên vào giữ tên, bạn thật sẽ thấy "đang thi ở máy khác" và gọi giáo viên; sơ đồ phòng máy và sự kiện đổi máy trên màn theo dõi. Trường `maCaNhan`, `saiMa` còn trong dữ liệu nhưng không dùng nữa.
3. Cùng phản hồi đó trả bản học sinh của đề nếu máy chưa có đúng bản (so mã băm); máy giữ đề trong IndexedDB. File nghe được tải trước ở bước "kiểm tra tai nghe".
4. Từ đây đến lúc nộp, máy học sinh **không cần máy chủ để làm bài**.

### 7.3 Làm bài và lưu bài

1. Mỗi lần học sinh chọn đáp án, máy lưu ngay vào IndexedDB trên máy.
2. Cứ 20 giây, máy gửi một gói gồm: `rev` mới, các câu vừa đổi, các sự việc (rời màn hình...).
3. Hàm `luuBai` kiểm vé rồi chạy một giao dịch trên đúng tài liệu bài làm: chỉ ghi khi `rev` gửi lên lớn hơn `rev` đang có và bài đang làm; gộp các câu đổi vào bài làm.
   - Gói đến trễ hoặc trùng thì không ghi gì, vô hại.
4. Máy chủ trả lời: giờ máy chủ, hạn nộp (có thể vừa được cộng giờ), và **thời gian chờ đến lần gửi sau** (10–60 giây).
5. Khi máy chủ chậm:
   - máy chủ tăng thời gian chờ đó;
   - máy học sinh gửi lại theo khoảng chờ tăng dần, cộng thêm vài giây ngẫu nhiên;
   - học sinh vẫn làm bài bình thường, không bị chặn màn hình.

### 7.4 Nộp bài và chấm

1. Nộp = một lệnh ghi bài cuối và đổi trạng thái sang `da_nop`.
   - Nộp lại lần hai thì trả đúng biên nhận cũ.
   - Biên nhận chỉ hiện khi máy chủ đã xác nhận.
2. **Hết giờ:** máy tự nộp, trễ ngẫu nhiên 0–30 giây để không dồn cùng một giây.
   - Máy chủ vẫn nhận bài muộn đến hạn + 5 phút, cho máy vừa có mạng lại.
   - Máy chủ chỉ ghi các câu trả lời có dấu thời gian trước hạn nộp.
3. **Giáo viên bấm "Kết thúc ca":** máy chủ chốt mọi bài đang làm bằng lần lưu gần nhất. Máy nào chưa gửi được thì hiện "Chờ máy gửi bài" đến khi máy gửi lại (gói mới hoặc cùng bản máy chủ đã có) hoặc hết ân hạn; hết ân hạn mà máy không gửi thì hiện "Đã chốt".
   - Giáo viên quên bấm: hàm hẹn giờ `tuKetThucCa` (5 phút một lần) tự kết thúc ca đã quá hạn + 5 phút, chốt và chấm bài như trên.
4. **Chấm:** ngay trong `nopBai` (và khi kết thúc ca, với các bài bị chốt). Đáp án của ca giữ trong bộ nhớ phiên bản hàm. Chấm lỗi thì bài vẫn nộp, điểm để trống; giáo viên bấm "Chấm lại cả ca" (`chamCa`). Chấp nhận thêm cách viết (`themDapAn`) thì chấm lại cả ca.

### 7.5 Theo dõi

- Trang giáo viên nghe (`onSnapshot`) tài liệu ca và các bài làm của ca (khoảng 50 tài liệu, lọc `gvId` + `caId`). Firestore đẩy về đúng tài liệu vừa đổi và chỉ tính lượt đọc cho tài liệu đó, nên rẻ hơn hỏi lại cả ca mỗi 10 giây.
- Chỉ giáo viên nghe; học sinh không nghe gì (không tải Firebase SDK).
- Một máy được tính là "mất kết nối" khi quá 60 giây chưa gửi gói nào. Tính theo giờ máy giáo viên so với lần lưu cuối (giờ máy chủ): máy giáo viên sai giờ nhiều thì hiện sai.

## 8. Những chỗ "chạy thử thì ổn, đông người thì vỡ"

| # | Vấn đề | Lộ ra khi | Cách chặn trong thiết kế |
|---|---|---|---|
| 1 | Dồn người lúc bắt đầu | 7h00 cả huyện cùng bấm vào | Trang qua CDN. Vào phòng một giao dịch; danh sách tên giữ 30 giây trong hàm. Ca hẹn trước nên bật sẵn phiên bản hàm được trước. |
| 2 | Dồn nộp lúc hết giờ | Tự nộp đúng một giây cho hàng nghìn máy | Trễ ngẫu nhiên 0–30 giây. Nộp + chấm một bài chỉ chạm tài liệu của bài đó; đáp án đã nằm trong bộ nhớ hàm. |
| 3 | Hàm khởi động lạnh | Phiên bản hàm mới bật lúc đông người | Mỗi phiên bản nhận 80 yêu cầu cùng lúc (`concurrency`), tối đa 30 phiên bản cho hàm học sinh. Trước mùa thi có thể đặt `minInstances` ≥ 1 (tốn tiền, bật theo mùa). Số chính xác chốt sau thử tải. |
| 4 | Một tài liệu bị tranh ghi | Có bộ đếm "đã nộp" trên tài liệu ca thi, mọi học sinh cùng cập nhật | Không có bộ đếm chung. Mỗi học sinh chỉ ghi tài liệu của mình (Firestore chịu ~1 lần ghi/giây trên một tài liệu; mỗi bài chỉ ghi 20 giây/lần). Số liệu tổng tính lúc đọc. |
| 5 | Theo dõi quá tải | Nhiều giáo viên nghe nhiều ca | Chỉ giáo viên nghe, mỗi người một ca ~50 tài liệu; Firestore tính đọc theo tài liệu vừa đổi. |
| 6 | Mất bài khi rớt mạng | Mạng trường chập chờn, 4G | Lưu trên máy trước, gửi sau. `rev` chặn gói cũ đè gói mới. Biên nhận chỉ hiện khi máy chủ đã nhận. |
| 7 | Nộp hai lần, bấm liên tục | Mạng chậm, học sinh bấm nhiều lần | Lệnh nộp cho kết quả như nhau dù gọi bao nhiêu lần. |
| 8 | Hai máy một tên, thi hộ | Học sinh chọn nhầm tên, hoặc cố ý | Khoá duy nhất (ca, học sinh) gắn với máy. Giáo viên mở khoá, có ghi nhật ký. |
| 9 | Đồng hồ máy học sinh sai | Máy phòng máy để sai giờ | Mọi phản hồi kèm giờ máy chủ. Hạn nộp do máy chủ giữ. |
| 10 | Đề bị sửa giữa giờ thi | Giáo viên sửa quiz trên GVĐM lúc đang thi | Đề đóng băng khi mở ca, mọi học sinh làm cùng một bản. |
| 11 | Lộ đáp án | Học sinh mở công cụ nhà phát triển | Đáp án không xuống máy học sinh, không nằm trong gói JavaScript. Chấm ở máy chủ. |
| 12 | Đoán mã cá nhân 4 số | Thử lần lượt 0000–9999 | Sai 5 lần thì khoá tên đó, giáo viên mở. **Không** giới hạn theo IP, vì cả phòng máy dùng chung một IP. |
| 13 | Mạng trường nghẽn | 40 máy cùng tải file nghe qua một đường cáp | Nén nhẹ (khoảng 1,5 MB), tải trước khi bắt đầu, giữ trong bộ nhớ đệm trình duyệt. Thử trên đường 4G. |
| 14 | Cập nhật app giữa mùa thi | Sửa lỗi lúc đang có ca | Không triển khai trong tuần thi. Trang đang mở giữ nguyên phiên bản. Khuôn dữ liệu chỉ thêm trường, không phá. |
| 15 | Một người vận hành | Lỗi lúc 7h sáng | Cảnh báo tự động, sổ tay xử lý sự cố, đề giấy dự phòng in sẵn từ app. |
| 16 | GVĐM lỗi hoặc đổi cấu trúc | Đồng bộ đề hỏng | Ca đang chạy không bị ảnh hưởng vì đề đã đóng băng. Đồng bộ lỗi thì báo, không xoá đề cũ. |
| 17 | Mất dữ liệu | Xoá nhầm, lỗi máy chủ | Bật PITR của Firestore (7 ngày) và sao lưu theo lịch. Luật cấm xoá (trừ lớp, học sinh, đề của mình; xoá lớp kèm ca thi qua hàm `xoaLop`, hộp xoá mời tải bảng điểm trước). Nhắc xuất Excel ngay sau ca. |

**Khi máy chủ sập hẳn:**
- **Giữa giờ:** học sinh vẫn làm tiếp, vì đề và file nghe đã nằm trên máy, bài lưu trên máy. Máy chủ có lại thì bài tự gửi. Giáo viên thấy "Chờ máy gửi bài".
- **Trước giờ, chưa vào được phòng:** chuyển sang đề giấy dự phòng.

## 8b. Chống gian lận và mạng chập chờn (theo góp ý của thầy Thịnh)

| Biện pháp | Chặn được gì | Không chặn được | Ghi chú |
|---|---|---|---|
| Ghi nhận rời màn hình (đổi tab, đổi cửa sổ, thoát toàn màn hình) | Mở tab khác tra cứu, mở app khác | Điện thoại để dưới bàn | Học sinh thấy cảnh báo ngay, giáo viên thấy số lần trên sơ đồ phòng và nhật ký |
| Khoá bài sau N lần rời màn hình (giáo viên chọn 3, 5 hoặc chỉ cảnh báo) | Cố tình rời nhiều lần | | Không tự nộp bài: lỡ tay bấm nhầm thì giáo viên mở khoá, bài vẫn giữ nguyên, có ghi nhật ký |
| Chặn bôi đen, sao chép, dán, chuột phải, in, phím F12/Ctrl+U | Chép đề dán vào AI, dán đáp án từ chỗ khác | Người rành máy tắt JavaScript hay dùng máy khác | Chỉ là rào chắn. Đáp án không nằm trên máy học sinh nên có mở F12 cũng không thấy đáp án |
| Dòng chữ "Đề thi chính thức, không chụp ảnh, không dùng AI giải bài" (tiếng Việt + tiếng Anh gửi cho AI) | Một số trợ lý AI có thể từ chối giải khi thấy dòng này trong ảnh | Nhiều AI vẫn giải | **Chưa kiểm chứng.** Sẽ thử với các AI phổ biến trước khi dùng thật; dù AI vẫn giải thì dòng chữ vẫn có tác dụng răn đe |
| Dấu chìm mờ trên vùng đề: họ tên, số máy, mã phòng | Ảnh chụp đề bị chia sẻ ra ngoài thì biết ảnh của máy nào, ca nào | Chụp xong không chia sẻ | Răn đe mạnh hơn dòng chữ: ai chụp cũng thấy tên mình trong ảnh |
| Trộn câu, trộn đáp án theo từng học sinh | Nhìn bài bạn bên cạnh | | Đã có từ bản 0.1 |

**Mạng chậm, rớt mạng (phía học sinh thấy gì):**
- Mạng tốt: "Đã lưu lên máy chủ HH:MM:SS".
- Mạng chậm: "Mạng chậm · đang gửi lại N thay đổi"; máy tự gửi lại theo khoảng chờ tăng dần (mục 7.3).
- Mất mạng: "Mất mạng · N thay đổi lưu trên máy, cứ làm tiếp"; giáo viên thấy máy đó đỏ trên sơ đồ.
- Nộp bài lúc mất mạng: màn "Bài đã nộp trên máy, đang chờ mạng để gửi", dặn không tắt máy. Có mạng lại thì tự gửi và hiện biên nhận. Giờ nộp tính theo lúc bấm nộp (máy chủ nhận muộn đến hạn + 5 phút, mục 7.4).

## 9. Kế hoạch thử tải (bắt buộc, trước khi có trường dùng thật)

**Công cụ:** k6, chạy từ 1–2 máy cloud thuê theo giờ. Mỗi máy ảo đi đủ đường của một học sinh thật:
1. vào phòng;
2. nhận đề kèm phản hồi vào phòng;
3. gửi gói lưu bài mỗi 20 giây trong 45 phút;
4. nộp bài.

**Kịch bản:**

| Mã | Mô tả |
|---|---|
| A | 500 học sinh: mốc thử nghiệm. |
| B | 5.000 học sinh: vào trong 2 phút, làm 45 phút, nộp trong 2 phút. |
| C | Tăng dần đến khi gãy, để biết trần thật của cỡ máy đang dùng. |
| D | Chặn máy chủ 3 phút giữa giờ (giả lập mất kết nối tới hàm). Yêu cầu không mất câu trả lời nào. |
| E | 30% máy mất mạng 5 phút rồi có lại. |

**Ngưỡng đạt:**
- p95 thời gian phản hồi: vào phòng < 1 giây, lưu bài < 0,5 giây, nộp < 1 giây.
- Lỗi sau khi đã thử lại < 0,1%.
- **0 câu trả lời bị mất:** đối chiếu số câu máy ảo đã trả lời với số câu trong Firestore.
- Không lỗi `RESOURCE_EXHAUSTED`/tranh giao dịch quá ngưỡng ở kịch bản B; số phiên bản hàm không chạm `maxInstances`.

**Thử thật:** một phòng máy 40 học sinh trên mạng trường, và một lần trên 4G.

Kết quả thử tải sẽ được gửi lại (biểu đồ, cỡ máy, chi phí mỗi tháng) **trước** khi làm phần giao diện đẹp.

## 10. Bảo mật dữ liệu và dữ liệu cá nhân

Nguyên tắc gốc: **mặc định cấm hết, mở từng cửa có kiểm**. Trình duyệt (cả giáo viên lẫn học sinh) bị coi là không đáng tin: mọi thứ gửi lên đều kiểm lại ở máy chủ, mọi thứ gửi xuống đều chỉ là phần người đó được xem.

### 10.1 Ai được chạm vào dữ liệu, qua cửa nào

| Ai | Cửa vào | Kiểm gì | Được làm gì |
|---|---|---|---|
| Người lạ (chưa đăng nhập) | Không có | Luật Firestore mặc định cấm | Không đọc, không ghi tài liệu nào |
| Học sinh | Chỉ 3 hàm: `vaoPhong`, `luuBai`, `nopBai` (2 hàm sau cần vé) | Vé HMAC: chữ ký, hạn, đúng bài, đúng máy, đúng đời vé; ca đang mở; chưa quá hạn nộp; gói đúng khuôn và giới hạn kích thước (≤ 64 KB, ≤ 200 câu, mỗi câu ≤ 2 KB) | Ghi đúng một tài liệu `baiLam` của mình, trong giao dịch. **Không** chạm Firestore trực tiếp |
| Giáo viên | Firebase Auth project Thi trên máy (đăng nhập Google) + App Check | Luật: `giaoVien/{uid}` chỉ chủ; ca, bài làm chỉ đọc khi `gvId` = uid. Hàm: kiểm đăng nhập, kiểm chủ ca/bài | Đọc/ghi lớp, đề của mình; đọc ca, kết quả của mình; mở ca, mở khoá, kết thúc, chấm qua hàm |
| Cloud Functions | Admin SDK, tài khoản dịch vụ mặc định của project (không tệp khoá) | Chỉ chạy mã đã deploy | Đọc đáp án, ghi bài làm, điểm |
| Người vận hành | Firebase Console / Google Cloud / Cloudflare / GitHub | Bật xác thực 2 lớp, ít người nhất có thể, quyền theo vai (IAM), ghi nhật ký thao tác | Bảo trì; không xem dữ liệu học sinh khi không cần |

Hàm của học sinh **tự kiểm vé trước mọi việc khác**. Hàm gửi lỗi ra ngoài chỉ là mã ngắn (`HttpsError` với mã như `VE_SAI`); lỗi gốc chỉ ghi mã vào nhật ký, không ghi họ tên/mã cá nhân/bài làm.

### 10.2 Cái gì được xuống trình duyệt

| Màn hình | Được xuống | **Không bao giờ** xuống |
|---|---|---|
| Học sinh, chọn tên | Họ tên, cờ "đang thi ở máy khác" | Mã HS, mã cá nhân 4 số, điểm, tên lớp khác |
| Học sinh, làm bài | Bản đề đã tách đáp án, bài làm của chính mình, giờ máy chủ, hạn nộp | Đáp án, cách chấm, bài của bạn khác |
| Học sinh, biên nhận | Mã biên nhận, số câu đã làm; điểm chỉ khi giáo viên bật "cho xem điểm" | Đáp án đúng (trừ khi giáo viên bật xem lại sau ca) |
| Giáo viên | Lớp, ca, kết quả của mình | Dữ liệu giáo viên khác, bản đáp án đã tách (`dapAn`), khoá ký vé |
| Mọi lỗi | Thông báo ngắn + mã lỗi | Đường dẫn tệp, nội dung lỗi gốc |

Mã cá nhân 4 số chỉ so ở máy chủ. Sai 5 lần thì khoá tên đó (mục 8, dòng 12).

### 10.3 Khoá bí mật

- Chỉ cấu hình web công khai được ra trình duyệt (`VITE_FIREBASE_*`, khoá site reCAPTCHA). An toàn nhờ luật Firestore/Storage + App Check, không nhờ giấu.
- Khoá ký vé `KHOA_KY_VE` ở Secret Manager (`firebase functions:secrets:set`), chỉ hàm học sinh đọc. Khi chạy giả lập: `functions/.secret.local` sinh ngẫu nhiên, không commit.
- **Không** tạo tệp khoá tài khoản dịch vụ (service account JSON). Hàm dùng tài khoản dịch vụ mặc định; người vận hành dùng `firebase login`/`gcloud auth` bằng tài khoản của mình.
- Token debug App Check chỉ có ở `npm run dev`; bản build bỏ hẳn, `quet-goi` kiểm lại.
- gitleaks chặn đẩy khoá lên GitHub (vòng sau). Sau build, quét mọi gói JavaScript (kể cả `functions/lib`) tìm khoá riêng tư.
- Kho mã không chứa dữ liệu học sinh thật; dữ liệu thử là tên giả.

### 10.4 Kiểm bảo mật tự động (chạy mỗi lần build)

Đây là phần trả lời "app check thế nào":
1. **Kiểm luật Firestore** (`tests/firebase/luat.test.ts`, trên trình giả lập): chưa đăng nhập không đọc được gì; `dapAn`, `phong` đóng với mọi người kể cả chủ ca; học sinh chỉ đúng 3 trường; chỉ chủ lớp xoá được lớp, đề không xoá được.
2. **Kiểm chéo quyền** (dữ liệu giả, 2 giáo viên, 2 học sinh):
   - giáo viên A đọc/sửa lớp, ca, bài của giáo viên B → phải bị từ chối (luật + hàm kiểm chủ);
   - vé học sinh X dùng cho bài của học sinh Y, vé sai chữ ký, vé máy khác/đời cũ → bị từ chối (`functions/src/ve.test.ts`, `xuLy.test.ts`);
   - vé hết hạn, ca đã kết thúc, gói quá hạn nộp → bị từ chối.
3. **Kiểm rò rỉ:** gọi mọi API phía học sinh rồi quét phản hồi, nếu có đáp án, mã HS, mã cá nhân thì test hỏng. Cộng với luật chặn ở 5.4.
4. **Kiểm gói thư viện:** npm audit, osv-scanner.
5. **Trước khi dùng thật:** quét OWASP ZAP trên bản thử, và nhờ một người ngoài (thầy Thịnh) thử tấn công.

### 10.5 Dữ liệu cá nhân (Luật 91/2025, Nghị định 356/2025)

- Thu tối thiểu (4 trường ở mục 6), mục đích rõ (chỉ để kiểm tra), xoá theo năm học, có nhật ký xoá.
- Nhà trường/giáo viên là bên quyết định dữ liệu; app là bên xử lý. Thoả thuận xử lý dữ liệu với giáo viên là điều khoản + ô đồng ý (bản 0.6.2):
  - Trang tĩnh `public/dieu-khoan/`, `public/chinh-sach-bao-mat/`; cam kết `CAM_KET` ở màn đăng nhập (ô không tích sẵn).
  - Hàm `dongYDieuKhoan` ghi `{phienBan, luc}` bằng giờ máy chủ vào `giaoVien/{uid}.dongY` và `lichSuDongY`. Trang chặn giáo viên chưa đồng ý bản hiện hành (`PHIEN_BAN_DIEU_KHOAN`).
  - Ô đồng ý tích trước khi đăng nhập được nhớ trong sessionStorage, gửi ngay sau khi đăng nhập xong.
- Đơn vị vận hành: HO KINH DOANH BAN VAN THINH. Hộ kinh doanh không phải lập hồ sơ đánh giá tác động xử lý dữ liệu (Điều 21, 22 Luật 91; Điều 41 Nghị định 356) khi dưới 100.000 người có dữ liệu và không xử lý dữ liệu nhạy cảm. Phần miễn này không gồm hồ sơ chuyển dữ liệu ra nước ngoài.
- Không thu email, SĐT của học sinh hay phụ huynh (thầy Thịnh quyết 22/12/2026); việc thông báo, xin đồng ý của phụ huynh là của nhà trường/giáo viên (cam kết trong điều khoản).
- Kết quả học tập, dữ liệu trẻ em không nằm trong danh mục dữ liệu nhạy cảm (Điều 4 Nghị định 356).
- Mã hoá khi truyền (HTTPS) và khi lưu (nhà cung cấp mã hoá ổ đĩa, bản sao lưu).
- Nhật ký máy chủ không ghi họ tên, mã cá nhân, nội dung bài làm.
- Sự cố lộ dữ liệu: có quy trình báo cơ quan quản lý và nhà trường trong thời hạn luật định (em chưa chắc thời hạn chính xác, cần người làm pháp chế xác nhận).
- **Vị trí máy chủ:** Firestore và Cloud Functions ở `asia-southeast1` (Singapore) là chuyển dữ liệu ra nước ngoài (Điều 20 khoản 1 Luật 91; Điều 17 khoản 1 Nghị định 356 nói rõ cả lưu trên đám mây nước ngoài). **Phải** lập hồ sơ đánh giá tác động, nộp bản chính cho cơ quan chuyên trách trong 60 ngày kể từ lần chuyển đầu (dữ liệu học sinh thật đầu tiên khoảng 09/12/2026). Không điểm miễn nào khớp: miễn đám mây chỉ cho dữ liệu người lao động; ân hạn Điều 41 không gồm Điều 20. Vùng Firestore không đổi được sau khi tạo. **Chưa làm.**
- Nghị định 356 Điều 12: dữ liệu trên đám mây mã hoá khi lưu và khi truyền, phân quyền chặt; hợp đồng với nhà cung cấp đám mây nêu rõ bảo vệ dữ liệu (điều khoản xử lý dữ liệu của Google Cloud).

### 10.6 Kiểm tra định kỳ trên máy tính (Thông tư 89/2026, Công văn 8709/BGDĐT-QLCL)

- Thông tư 89/2026 (hiệu lực 01/12/2026) thêm khoản 6 Điều 7 Thông tư 22/2021: nhà trường chỉ tổ chức khi đủ cơ sở vật chất, hạ tầng, phần mềm phù hợp; báo trước hình thức cho học sinh và cha mẹ; bài làm điện tử có giá trị như bài giấy khi bảo đảm toàn vẹn, xác thực, bảo mật; sự cố thì kiểm tra lại hoặc làm bài giấy trong 7 ngày làm việc. Áp dụng THCS, THPT; trách nhiệm thuộc nhà trường.
- Công văn 8709 (03/12/2026): Sở chọn mô hình, lộ trình, rà soát phần mềm trước khi triển khai. Phụ lục IV là yêu cầu phần mềm để "tham khảo", không có thủ tục cấp phép. Lớp 9, 12 làm đề chung do Sở ra và phải giữ bí mật: điều khoản cấm tải lên.
- Phụ lục IV so với app (22/12/2026). Đã có: trộn câu và đáp án mỗi em một mã đề; giữ bài khi mất mạng; đổi máy giữ bài và thời gian còn lại; nhật ký sự việc; chấm tự động; xuất Excel; xuất bài làm từng em ra PDF (trang Kết quả, in như bài giấy, đúng mã đề em thấy, câu chọn khoanh đỏ). Còn thiếu:
  - Vai lãnh đạo nhà trường; phân quyền soạn, duyệt câu hỏi; phân công giám sát.
  - Ghi thời gian làm từng câu; kiểm cấu hình máy và cho học sinh thử chuột, phím trước khi thi; bù giờ.
  - Ngân hàng câu hỏi theo lớp, môn, chủ đề, yêu cầu cần đạt, mức độ; ra đề và rút đề theo ma trận.
  - Làm phách khi chấm tự luận.
  - Chặn mở ứng dụng khác, điều khiển từ xa, màn hình phụ: trang web không làm được, chỉ phát hiện rời màn hình.
- Tính toàn vẹn, xác thực (khoản 6) còn yếu: chọn tên bằng số báo danh dễ đoán (7.2); ân hạn 5 phút nhận cả câu sửa sau giờ (mục 14); người có quyền Editor sửa được điểm trong Firestore mà không để dấu vết trong app.

## 10b. Giữ mã gọn: không lặp, dễ sửa, dễ thêm tính năng

| Luật | Cách giữ | Công cụ kiểm tự động |
|---|---|---|
| Một tính năng một thư mục, `index.ts` là cửa | Module khác chỉ nhập qua `index.ts` | dependency-cruiser |
| Không lặp lại chính mình (DRY) | Khuôn dữ liệu (schema) viết một lần trong `shared.ts`, dùng cho cả kiểm phía trình duyệt lẫn máy chủ. Hằng số (thời gian lưu bài, ân hạn nộp...) ở một chỗ | jscpd báo đoạn mã trùng |
| Module lõi không biết dạng câu cụ thể | Đi qua sổ đăng ký (5.1) | dependency-cruiser |
| Không để mã thừa | Xoá hàm, file, thư viện không dùng | knip |
| Dùng chung khi có từ 2 nơi cần | Đưa vào `core/`, không tách vụn trước khi cần | soát khi duyệt mã |
| Mọi thay đổi có kiểm | Test riêng của dạng câu, bộ kiểm chung, kiểm bảo mật 10.4, e2e | chạy mỗi lần build, hỏng thì không triển khai |
| Mã do AI viết vẫn phải soát | Mỗi tính năng: AI viết → AI thứ hai (Codex) soát chéo → người đọc phần khó (thầy Thuận khi làm chung, không thì thầy Thịnh) → test tự động qua mới gộp | quy trình |

## 11. Kết nối với GVĐM (vòng sau, chưa quyết, cần thầy Thịnh)

1. **Đăng nhập:** không còn dùng GVĐM (bản 0.6.1). App không có quyền gì trên project GVĐM.
1b. **Gói/quyền của giáo viên:** bản thử miễn phí. Sớm nhất sau 01/02/2027 mới tính thu phí; cách làm chưa quyết (ví dụ mã kích hoạt có chữ ký, hoặc kích hoạt tay).
2. **Đọc đề:** cần một cách đọc chỉ-đọc, có kèm phiên bản hoặc thời điểm sửa để biết đề đã đổi.
   - Phương án 1: một endpoint HTTP kiểm tra token Firebase.
   - Phương án 2: luật Firestore cho phép đọc đề của chính giáo viên đó.
3. **Định dạng đề:** cần mô tả các dạng câu GVĐM đang có, để chuyển đổi đúng.
4. App **không ghi gì ngược lại** vào GVĐM.

## 12. Chưa biết, cần kiểm

- Số phiên bản hàm cần cho 5.000 học sinh, và chi phí Firestore + Functions mỗi tháng: biết sau thử tải.
- Số học sinh thật có thể dồn cùng giờ: cần số liệu từ GVĐM (số giáo viên hoạt động, giờ cao điểm).
- Máy chủ: đã đặt ở Singapore, không đổi được; còn nợ hồ sơ chuyển dữ liệu ra nước ngoài (10.5).
- Thời hạn lưu bài làm: Thông tư 08/2025 bắt lưu bài kiểm tra định kỳ 2 năm, trái với "tự xoá sau năm học" (mục 6, constitution IV; việc tự xoá chưa làm). Đã quyết (thầy Thịnh, 22/12/2026): trường tự lưu bằng tệp PDF bài làm xuất ở trang Kết quả; app không cam kết giữ 2 năm.

## 13. Thứ tự làm

1. Khung dữ liệu với luật Firestore và bộ kiểm bảo mật 10.4, khuôn dạng câu với 3 dạng đầu (trắc nghiệm, đúng/sai, trả lời ngắn) và bộ kiểm tra chung, 3 lệnh nóng, thử tải kịch bản A–E. **Làm trước giao diện.**
2. Giao diện giáo viên và học sinh theo bản mẫu đã thống nhất.
3. Thử một phòng máy thật.
4. Dùng thử giữa kì II/2027.

## 14. Quyết định khi dựng khung (bản 0.5, sửa ở 0.6 cho Firebase)

| Việc | Chọn | Lý do |
|---|---|---|
| Vé học sinh | `baiId.hết_hạn.mã_máy.đời_vé.HMAC-SHA256`, ký/kiểm trong hàm (khoá ở Secret Manager); kiểm máy + đời vé trên tài liệu bài trong giao dịch | Cho đổi máy thì đời vé tăng, mọi vé cũ (kể cả máy cũ quay lại) hết dùng |
| Học sinh gọi hàm | `fetch` thuần theo giao thức callable (POST `{data}` → `{result}`/`{error}`), không Firebase SDK | Gói JS học sinh nhỏ; hàm vẫn là `onCall` nên phía giáo viên dùng SDK được |
| Đóng băng đề, chấm | Hàm `moCa`, `nopBai`, `chamCa` dùng mã `split()`/`grade()` của dạng câu; `functions/src` đóng gói cùng mã dùng chung bằng esbuild | Một nguồn chấm điểm duy nhất cho test và máy chủ |
| Chấm ngay lúc nộp | Thay hàng đợi: chấm trong giao dịch nộp; lỗi thì để trống điểm, "Chấm lại" | Firestore + hàm co giãn theo yêu cầu, không cần máy chấm riêng; ít phần chuyển động hơn |
| Logic thuần | `functions/src/xuLy.ts`: mọi quyết định vào phòng/lưu/nộp/khoá/kết thúc là hàm thuần, test không cần trình giả lập | Máy dev chưa có Java cho trình giả lập; vẫn chứng minh được logic |
| Kiểm gói lưu bài | Trong hàm: object ≤ 64 KB, ≤ 200 câu, câu có trong đề, đúng dạng, mỗi câu ≤ 2 KB, chỉ giữ `{type, v, a}`; kiểm sâu theo khuôn dạng câu khi chấm | Sai khuôn thì 0 điểm, không hỏng việc chấm |
| Kết thúc ca | Chốt bài đang làm bằng lần lưu gần nhất (từng bài một giao dịch, 25 bài một lượt); máy gửi gói cuối muộn trong 5 phút vẫn được nhận | Đúng "Chờ máy gửi bài" ở mục 7.4 |
| Xoá dữ liệu | Luật cấm xoá ở mọi chỗ (vòng này), trừ lớp chưa có ca thi (có hộp xác nhận) | Kết quả thi không mất vì một lần bấm xoá |
| Một bài một thẻ | Trang làm bài giữ khoá `navigator.locks` theo mã bài; thẻ thứ hai chờ | Hai thẻ cùng rev sẽ làm mất câu trả lời |
| Đăng nhập giáo viên | Một app Firebase, đăng nhập Google của chính project (bản 0.6.1; bản 0.6 từng đi qua project GVĐM) | Ít phần chuyển động, không phụ thuộc project khác |

Giới hạn đã biết (soát chéo 03/12/2026, chưa sửa ở vòng 001):
- Ân hạn 5 phút nhận cả câu trả lời sửa sau giờ: máy chủ không phân biệt được câu làm trước hay sau hạn (dấu giờ của máy học sinh không tin được). Cần quyết: chốt cứng tại hạn hay giữ ân hạn cho máy mất mạng.
- Danh sách tên chỉ bảo vệ bằng mã phòng 6 số; chưa giới hạn số lần tra theo nguồn. Bộ nhớ đệm danh sách ở hàm giữ tối đa 30 giây sau khi đóng ca.
- "Mất kết nối" trên trang theo dõi tính theo giờ máy giáo viên (mục 7.5).
- Trình giả lập Firebase cần Java; máy dev chưa cài nên `tests/firebase` chưa chạy lần nào.
- Vé là chuỗi mang theo được: ai chép được vé (cùng máy, còn hạn) thì gửi được bài thay. Muốn chặt hơn cần khoá riêng của phiên trình duyệt ký từng yêu cầu.

