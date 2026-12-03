# ARCHITECTURE.md · Thi trên máy

Bản 0.5 · 03/12/2026 · Ma Văn Thuận
Đổi so với 0.4 (đã thống nhất với thầy Thịnh): front-end là trang tĩnh Vite + React + TypeScript, không Next.js chạy máy chủ; mọi xử lý ở Supabase (Postgres + RPC + Edge Functions); sau đặt trên Cloudflare Pages + R2, không Vercel. Ghi thêm các quyết định khi dựng khung (mục 14). Bản cũ: `ARCHITECTURE-ban-0.4.md`. Đặc tả chi tiết vòng đầu: `specs/001-vong-thi-toi-thieu/`.
Đổi so với 0.3: thêm mục 8b (chống gian lận, mạng chập chờn) theo góp ý của thầy Thịnh.
Đổi so với 0.2: viết lại mục 10 (ai chạm CSDL qua cửa nào, cái gì được xuống trình duyệt, kiểm bảo mật tự động), thêm mục 10b (giữ mã gọn).
Đổi so với 0.1: tách mỗi dạng câu thành một thư mục riêng theo một khuôn chung (góp ý của thầy Thịnh), tách ngữ liệu nghe/đọc khỏi dạng câu.
Trạng thái: **đã dựng khung** (vòng 001: dạng câu, CSDL + RLS, 3 lệnh nóng, giao diện tối thiểu); chưa thử tải, chưa có trường dùng.

## 0. Nói thẳng trước

- Bản trong video chỉ là một file HTML. Dữ liệu là dữ liệu giả, lưu trong trình duyệt (localStorage), không có máy chủ nào. Bản đó chỉ để thống nhất giao diện và các bước bấm, **không chứng minh được gì về khả năng chịu tải**.
- Tài liệu này mô tả hệ thống thật sẽ xây. Trọng tâm là những chỗ dễ vỡ khi hàng nghìn học sinh vào cùng lúc, và cách thử tải **trước** khi cho bất kỳ trường nào dùng.
- Các con số tải ở dưới là ước tính để thiết kế. Chỉ tin được sau khi chạy thử tải (mục 9).

## 1. Phạm vi

**Làm:**
- Giáo viên đăng nhập Google, dùng chung tài khoản GVĐM.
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
        │ trang + đề + file nghe                    │
        ▼                                           ▼
  ┌──────────────────── CDN (bộ nhớ đệm) ─────────────────────┐
  │ trang tĩnh · đề đã đóng băng (KHÔNG có đáp án) · file nghe │
  └────────────────────────────────────────────────────────────┘
        │ 3 lệnh nóng:                              │ trang giáo viên:
        │ vào phòng · lưu bài · nộp bài             │ đề, lớp, ca thi, kết quả
        ▼                                           ▼
  ┌──────────── API mỏng ─────────────┐     ┌──── Đăng nhập ─────┐
  │ hàm Postgres (RPC) + hàm edge     │     │ Firebase Auth GVĐM │
  │ qua bộ gộp kết nối                │     └────────────────────┘
  └──────────────┬────────────────────┘
                 ▼
     Postgres (Supabase) ── sao lưu theo thời điểm (PITR)
          ▲                     ▲
   Hàng đợi chấm điểm      Đồng bộ đề từ GVĐM (kéo về, một chiều)
```

**Nguyên tắc:**
1. Phần nặng (trang, đề, file nghe) phục vụ từ CDN.
2. Máy chủ chỉ nhận 3 lệnh nhỏ.
3. Mỗi học sinh chỉ ghi vào đúng một dòng dữ liệu của mình.

## 4. Công nghệ

| Phần | Chọn | Lý do |
|---|---|---|
| Giao diện | Vite + React + TypeScript, build ra trang tĩnh với hai lối vào: `index.html` (giáo viên), `thi.html` (học sinh). Đặt trên Cloudflare Pages. | Không trang nào cần máy chủ dựng; CDN chịu được đông người; Cloudflare không tính tiền theo lượt như Vercel. |
| Cơ sở dữ liệu và xử lý | Postgres (Supabase), dùng bộ gộp kết nối (Supavisor). Mọi xử lý ở hàm Postgres (RPC) và Supabase Edge Functions; đề đóng băng + file nghe trên R2 (vòng đầu tạm dùng Supabase Storage công khai). | Báo cáo, xuất Excel, thống kê theo câu viết bằng SQL dễ. Có phân quyền theo dòng (RLS) và sao lưu PITR. |
| Đăng nhập giáo viên | Firebase Auth của GVĐM, Supabase nhận làm nhà cung cấp đăng nhập ngoài. Vòng thử dùng tạm nút "tài khoản demo" (đăng nhập ẩn danh Supabase), gom trong module `dang-nhap` để thay sau. | Cùng uid với GVĐM. Giáo viên không phải đăng nhập hai lần. Mã giáo viên lưu dạng chữ (`sub` của JWT) nên đổi sang uid Firebase không phải đổi kiểu cột. |
| Đăng nhập học sinh | Không có tài khoản. Nhập mã phòng, chọn tên, nhập mã cá nhân 4 số. Máy chủ cấp vé ký số ngắn hạn. | Hợp học sinh THCS vùng cao. |
| Chấm điểm | Hàng đợi ở máy chủ. | Đáp án không bao giờ xuống máy học sinh. |
| Theo dõi lỗi | Sentry, đo thời gian phản hồi, cảnh báo qua Zalo/Telegram. | Chỉ một người vận hành, nên lỗi phải tự báo. |

**Phương án khác: Firestore** (GVĐM đang dùng Firebase).
- Ưu: tự co giãn khi ghi nhiều.
- Nhược: trả tiền theo từng lượt đọc/ghi; thống kê và báo cáo khó hơn.

Mục này em muốn bàn thêm với thầy Thịnh. Đổi sang Firestore thì phần thiết kế ở mục 7 và 8 vẫn giữ nguyên.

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
| `fromGvdm`, `fromWord` | import | Chuyển câu từ nguồn ngoài; báo lỗi rõ khi không chuyển được. | máy chủ |
| `excelColumns`, `printView` | export | Cột Excel kết quả, bản in đề giấy. | máy chủ |

**Bộ kiểm tra chung** chạy cho mọi dạng câu, kể cả dạng thêm sau này:
- `split()` xong thì bản học sinh không còn chứa bất kỳ giá trị nào của đáp án.
- Bỏ trống thì được 0 điểm. Chấm hai lần ra cùng kết quả. Điểm không vượt điểm tối đa.
- Xáo theo cùng một hạt giống thì ra cùng một thứ tự. Đổi về thứ tự gốc rồi chấm thì đúng.
- Câu trả lời sai khuôn (quá dài, sai kiểu) bị từ chối, không làm hỏng việc chấm.

**Thêm dạng câu mới** chỉ là thêm một thư mục và một dòng vào hai sổ đăng ký. Các module lõi không phải sửa.

### 5.2 Ngữ liệu nghe và đọc tách khỏi dạng câu

"Nghe" không phải dạng câu. Câu nghe vẫn là trắc nghiệm hoặc đúng/sai, chỉ gắn thêm file nghe. Vì vậy em tách riêng phần ngữ liệu:

```
stimuli/
  audio/     giới hạn số lần nghe, tải trước, thanh tiến trình
  passage/   đoạn văn đọc hiểu dùng chung cho một nhóm câu
```

Một đề là danh sách **nhóm câu**: một ngữ liệu (có thể không có) cùng nhiều câu thuộc các dạng bất kỳ. Thêm dạng ngữ liệu mới (ảnh, video) cũng chỉ thêm một thư mục, như dạng câu.

### 5.3 Toàn bộ cây thư mục

```
thi-tren-may/
  index.html, thi.html lối vào giáo viên / học sinh (Vite, trang tĩnh)
  src/
   app/giao-vien/      de · lop · ca-thi · theo-doi · ket-qua   (sau thêm tong-quan · ket-noi)
   app/hoc-sinh/       vao-thi · lam-bai · bien-nhan
   question-types/     xem 5.1
   stimuli/            xem 5.2
   dung-chung/         kết nối Supabase (chỉ URL + khoá anon), hằng số, giao diện chung, đề mẫu
   may-chu.ts          lối vào gói mã máy chủ (đóng băng đề, chấm) → supabase/functions/_shared/may-chu.js
   modules/            module lõi, không biết dạng câu cụ thể nào
    dong-bo-gvdm/      kéo đề, đọc phiên bản; gọi import.ts của từng dạng
    lop-hoc/           đọc Excel CSDL ngay trên máy, chỉ gửi 3 cột lên máy chủ
    de-thi/            đóng băng đề; gọi split() của từng dạng
    ca-thi/            mở ca, mã phòng, cộng giờ, kết thúc ca
    lam-bai/           phía học sinh: lưu tạm, gửi lại, đồng hồ; gọi client.ts
    cham-diem/         hàng đợi chấm; gọi grade() của từng dạng
    theo-doi/          bản tóm tắt phòng thi
    xuat-excel/        mẫu CSDL / vnEdu / SMAS; ghép excelColumns của từng dạng
    bao-mat/           phía học sinh: mã máy, ghi rời màn hình, chặn sao chép (vé ký số nằm trong SQL)
    dang-nhap/         đăng nhập giáo viên (demo → Google → Firebase GVĐM)
  supabase/
    migrations/        chỉ thêm migration mới; RPC luu_bai, nop_bai, tom_tat_ca... nằm trong migration
    functions/         vao-phong, mo-ca, may-cham
  tests/
    sql/               chạy migration thật trên PGlite (Postgres trong Node): RLS, vé, lưu/nộp, rò rỉ
    bao-mat/           kiểm 10.4 chạy thẳng lên project Supabase thử
    quy-tac/           luật chặn, gói mã máy chủ
    e2e/               Playwright, chạy trên Chrome 109 (vòng sau)
    load/              k6: kịch bản A (vòng sau: B–E)
```

### 5.4 Luật chặn (chạy tự động mỗi lần build)

1. Mọi mã chạy trên trình duyệt (cả trang giáo viên lẫn học sinh) **không được nhập** bất kỳ `server.ts` nào, cũng như `registry.server.ts`, `modules/cham-diem`, `modules/de-thi`. Công cụ dependency-cruiser chặn, sai thì build hỏng.
2. Chốt thứ hai: sau khi build, quét gói JavaScript của học sinh. Hễ thấy tên hàm `split`/`grade` hoặc một đáp án mẫu cài sẵn trong đề thử thì build hỏng.
3. Module lõi không được nhập thẳng một dạng câu cụ thể. Chỉ được đi qua sổ đăng ký.

## 6. Tổ chức dữ liệu

| Bảng | Một dòng là | Cột chính | Ghi chú |
|---|---|---|---|
| `teachers` | 1 giáo viên | uid GVĐM, tên, trường | |
| `classes` | 1 lớp trong 1 năm học | giáo viên, tên lớp, năm học | |
| `students` | 1 học sinh | mã HS (chữ), họ tên, lớp, mã cá nhân 4 số | Chỉ 4 trường này. Không lưu ngày sinh, dân tộc, địa chỉ, số điện thoại, ảnh. |
| `exams` | 1 đề kéo từ GVĐM | id đề GVĐM, phiên bản, nội dung | Kéo lại khi phiên bản ở GVĐM đổi. Nội dung là danh sách nhóm câu; mỗi câu ghi dạng câu và phiên bản khuôn (`{type, v, ...}`). |
| `exam_snapshots` | 1 đề đã đóng băng | bản học sinh (không đáp án), bản đáp án, mã băm | Không đổi sau khi tạo. |
| `sessions` | 1 ca thi | snapshot, lớp, mã phòng, giờ bắt đầu, thời lượng, cài đặt, trạng thái | Không có bộ đếm (xem mục 8, dòng 4). |
| `attempts` | 1 học sinh trong 1 ca | máy, hạt giống xáo câu, hạn nộp, bài làm (JSONB, theo mã câu: `{q12: {type, v, a}}`), số phiên bản `rev`, trạng thái, điểm | Dòng duy nhất được ghi liên tục trong giờ thi. Khoá duy nhất (ca, học sinh). |
| `attempt_events` | 1 sự việc | rời màn hình, mất mạng, cộng giờ, giáo viên mở khoá | Chỉ thêm, không sửa. Chia bảng theo tháng. |
| `accepted_answers` | 1 cách viết được chấp nhận | ca, câu, đáp án thêm | Thêm vào thì chấm lại cả ca. |

**Chỉ mục:**
- `attempts(session_id)`
- khoá duy nhất `attempts(session_id, student_id)`
- `sessions(room_code)`, duy nhất trong các ca đang mở

**Bảng `attempts`:**
- Cột bài làm không đánh chỉ mục.
- Đặt `fillfactor` khoảng 70, để mỗi lần cập nhật được ghi ngay tại chỗ (HOT update).

**Phiên bản dạng câu:** khi khuôn của một dạng câu đổi, bài đã làm vẫn được chấm bằng đúng phiên bản `v` đã ghi trong đề đóng băng. Muốn vậy, `server.ts` phải giữ được cách chấm của các phiên bản cũ còn trong năm học.

**Giữ và xoá:**
- Dữ liệu học sinh và bài làm tự xoá sau năm học (mặc định 31/05). Giáo viên được nhắc xuất Excel trước khi xoá.
- Dữ liệu học sinh không bao giờ nằm trong mã nguồn hay trên GitHub.

## 7. Bốn luồng nóng

### 7.1 Mở ca (làm trước giờ thi)

1. Giáo viên chọn đề.
2. Máy chủ đóng băng đề. Mỗi câu được tách bằng `split()` của dạng câu đó thành hai bản:
   - bản học sinh đưa lên CDN, đường dẫn có mã băm, rồi gọi trước một lần để CDN giữ sẵn;
   - bản đáp án chỉ nằm trong CSDL.
3. File nghe được nén MP3 mono 32–48 kbps. 5 phút nghe nặng khoảng 1,2–1,8 MB.
4. Ca thi được hẹn giờ trước. Nhờ vậy máy chủ biết trước giờ đó có bao nhiêu học sinh để nâng cỡ máy. Một khung giờ vượt sức chịu thì báo giáo viên khi hẹn.

### 7.2 Vào phòng

1. Học sinh mở trang tĩnh (lấy từ CDN) và nhập mã phòng. Máy chủ trả danh sách tên của ca. Danh sách giữ trong bộ nhớ đệm 30 giây.
2. Học sinh chọn tên và nhập mã cá nhân. Máy chủ chạy một lệnh `INSERT ... ON CONFLICT` vào `attempts`:
   - tên đã có máy khác giữ → báo "tên đang thi ở máy khác", giáo viên mở khoá;
   - thành công → trả vé ký số (attempt, ca, hạn nộp, giờ máy chủ).
3. Máy học sinh tải đề từ CDN. File nghe được tải trước ở bước "kiểm tra tai nghe".
4. Từ đây đến lúc nộp, máy học sinh **không cần máy chủ để làm bài**.

### 7.3 Làm bài và lưu bài

1. Mỗi lần học sinh chọn đáp án, máy lưu ngay vào IndexedDB trên máy.
2. Cứ 20 giây, máy gửi một gói gồm: `rev` mới, các câu vừa đổi, các sự việc (rời màn hình...).
3. Máy chủ chạy một câu lệnh:
   `UPDATE attempts SET answers = answers || $doi, rev = $rev WHERE id = $id AND rev < $rev AND status = 'dang_lam'`
   - Gói đến trễ hoặc trùng thì không ghi gì, vô hại.
4. Máy chủ trả lời: giờ máy chủ, hạn nộp (có thể vừa được cộng giờ), và **thời gian chờ đến lần gửi sau** (10–60 giây).
5. Khi CSDL chậm:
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
3. **Giáo viên bấm "Kết thúc ca":** máy chủ chốt mọi bài đang làm bằng lần lưu gần nhất. Máy nào chưa gửi được thì hiện "Chờ máy gửi bài".
4. **Chấm:** máy chấm lấy từng mẻ bài đã nộp, vài giây một lần. Đáp án của ca được giữ trong bộ nhớ. Trang kết quả có thể hiện "đang chấm" vài giây.

### 7.5 Theo dõi

- Giáo viên hỏi `tom_tat_ca` mỗi 10 giây. Đây là một truy vấn trên các dòng `attempts` của ca (khoảng 50 dòng).
- Một máy được tính là "mất kết nối" khi quá 60 giây chưa gửi gói nào.
- **Không** đăng ký nhận thay đổi theo từng dòng (realtime): cách đó nhân số người theo dõi với số lần ghi, dễ quá tải nhất.

## 8. Những chỗ "chạy thử thì ổn, đông người thì vỡ"

| # | Vấn đề | Lộ ra khi | Cách chặn trong thiết kế |
|---|---|---|---|
| 1 | Dồn người lúc bắt đầu | 7h00 cả huyện cùng bấm vào | Phần nặng đi qua CDN. Vào phòng chỉ tốn một lệnh ghi. Ca hẹn trước nên nâng cỡ máy được trước. |
| 2 | Dồn nộp lúc hết giờ | Tự nộp đúng một giây cho hàng nghìn máy | Trễ ngẫu nhiên 0–30 giây. Nộp chỉ ghi trạng thái. Chấm sau, qua hàng đợi. |
| 3 | Hết kết nối CSDL | Mỗi yêu cầu mở một kết nối Postgres riêng | Mọi truy vấn đi qua bộ gộp kết nối, không mở kết nối thẳng từ hàm. |
| 4 | Một dòng bị tranh ghi | Có bộ đếm "đã nộp" trên dòng ca thi, mọi học sinh cùng cập nhật | Không có bộ đếm chung. Mỗi học sinh chỉ ghi dòng của mình. Số liệu tổng tính lúc đọc. |
| 5 | Realtime quá tải | Màn theo dõi nhận thay đổi từng dòng | Giáo viên hỏi bản tóm tắt mỗi 10 giây. |
| 6 | Mất bài khi rớt mạng | Mạng trường chập chờn, 4G | Lưu trên máy trước, gửi sau. `rev` chặn gói cũ đè gói mới. Biên nhận chỉ hiện khi máy chủ đã nhận. |
| 7 | Nộp hai lần, bấm liên tục | Mạng chậm, học sinh bấm nhiều lần | Lệnh nộp cho kết quả như nhau dù gọi bao nhiêu lần. |
| 8 | Hai máy một tên, thi hộ | Học sinh chọn nhầm tên, hoặc cố ý | Khoá duy nhất (ca, học sinh) gắn với máy. Giáo viên mở khoá, có ghi nhật ký. |
| 9 | Đồng hồ máy học sinh sai | Máy phòng máy để sai giờ | Mọi phản hồi kèm giờ máy chủ. Hạn nộp do máy chủ giữ. |
| 10 | Đề bị sửa giữa giờ thi | Giáo viên sửa quiz trên GVĐM lúc đang thi | Đề đóng băng khi mở ca, mọi học sinh làm cùng một bản. |
| 11 | Lộ đáp án | Học sinh mở công cụ nhà phát triển | Đáp án không xuống máy học sinh, không nằm trong gói JavaScript. Chấm ở máy chủ. |
| 12 | Đoán mã cá nhân 4 số | Thử lần lượt 0000–9999 | Sai 5 lần thì khoá tên đó, giáo viên mở. **Không** giới hạn theo IP, vì cả phòng máy dùng chung một IP. |
| 13 | Mạng trường nghẽn | 40 máy cùng tải file nghe qua một đường cáp | Nén nhẹ (khoảng 1,5 MB), tải trước khi bắt đầu, giữ trong bộ nhớ đệm trình duyệt. Thử trên đường 4G. |
| 14 | Cập nhật app giữa mùa thi | Sửa lỗi lúc đang có ca | Không triển khai trong tuần thi. Trang đang mở giữ nguyên phiên bản. Thay đổi CSDL chỉ thêm, không phá. |
| 15 | Một người vận hành | Lỗi lúc 7h sáng | Cảnh báo tự động, sổ tay xử lý sự cố, đề giấy dự phòng in sẵn từ app. |
| 16 | GVĐM lỗi hoặc đổi cấu trúc | Đồng bộ đề hỏng | Ca đang chạy không bị ảnh hưởng vì đề đã đóng băng. Đồng bộ lỗi thì báo, không xoá đề cũ. |
| 17 | Mất dữ liệu | Xoá nhầm, lỗi CSDL | Sao lưu PITR. Nhắc xuất Excel ngay sau ca. |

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
2. tải đề từ CDN;
3. gửi gói lưu bài mỗi 20 giây trong 45 phút;
4. nộp bài.

**Kịch bản:**

| Mã | Mô tả |
|---|---|
| A | 500 học sinh: mốc thử nghiệm. |
| B | 5.000 học sinh: vào trong 2 phút, làm 45 phút, nộp trong 2 phút. |
| C | Tăng dần đến khi gãy, để biết trần thật của cỡ máy đang dùng. |
| D | Tắt CSDL 3 phút giữa giờ. Yêu cầu không mất câu trả lời nào. |
| E | 30% máy mất mạng 5 phút rồi có lại. |

**Ngưỡng đạt:**
- p95 thời gian phản hồi: vào phòng < 1 giây, lưu bài < 0,5 giây, nộp < 1 giây.
- Lỗi sau khi đã thử lại < 0,1%.
- **0 câu trả lời bị mất:** đối chiếu số câu máy ảo đã trả lời với số câu trong CSDL.
- CPU CSDL dưới 70% ở kịch bản B.

**Thử thật:** một phòng máy 40 học sinh trên mạng trường, và một lần trên 4G.

Kết quả thử tải sẽ được gửi lại (biểu đồ, cỡ máy, chi phí mỗi tháng) **trước** khi làm phần giao diện đẹp.

## 10. Bảo mật CSDL và dữ liệu cá nhân

Nguyên tắc gốc: **mặc định cấm hết, mở từng cửa có kiểm**. Trình duyệt (cả giáo viên lẫn học sinh) bị coi là không đáng tin: mọi thứ gửi lên đều kiểm lại ở máy chủ, mọi thứ gửi xuống đều chỉ là phần người đó được xem.

### 10.1 Ai được chạm vào CSDL, qua cửa nào

| Ai | Cửa vào | Kiểm gì | Được làm gì |
|---|---|---|---|
| Người lạ (khoá công khai `anon`) | Không có | Mọi bảng bật RLS, không có quyền nào cho `anon` | Không đọc, không ghi bảng nào |
| Học sinh | Chỉ 3 hàm RPC: `luu_bai`, `nop_bai` (cần vé) và hàm edge `vao-phong` | Vé ký số: chữ ký, hạn, đúng `attempt_id`; ca đang mở; chưa quá hạn nộp; dữ liệu đúng khuôn dạng câu (5.1); giới hạn kích thước gói | Ghi đúng một dòng `attempts` của mình. **Không** được truy vấn bảng trực tiếp |
| Giáo viên | Supabase với token Firebase GVĐM | Chữ ký token, đúng project GVĐM, còn hạn; RLS `teacher_id = uid` trên lớp, học sinh, ca, bài làm | Đọc/ghi lớp, ca, kết quả của chính mình |
| Máy chấm, đồng bộ GVĐM | Hàm edge với khoá `service_role` | Khoá chỉ nằm ở biến môi trường máy chủ | Đọc đáp án, ghi điểm |
| Người vận hành | Bảng điều khiển Supabase/Cloudflare/GitHub | Bật xác thực 2 lớp, ít người nhất có thể, ghi nhật ký thao tác | Bảo trì; không xem dữ liệu học sinh khi không cần |

Hàm RPC của học sinh chạy với quyền riêng (`security definer`) nhưng **tự kiểm vé ở dòng đầu tiên**. Mọi tham số đều qua tham số hoá, không ghép chuỗi SQL.

### 10.2 Cái gì được xuống trình duyệt

| Màn hình | Được xuống | **Không bao giờ** xuống |
|---|---|---|
| Học sinh, chọn tên | Họ tên, cờ "đang thi ở máy khác" | Mã HS, mã cá nhân 4 số, điểm, tên lớp khác |
| Học sinh, làm bài | Bản đề đã tách đáp án, bài làm của chính mình, giờ máy chủ, hạn nộp | Đáp án, cách chấm, bài của bạn khác |
| Học sinh, biên nhận | Mã biên nhận, số câu đã làm; điểm chỉ khi giáo viên bật "cho xem điểm" | Đáp án đúng (trừ khi giáo viên bật xem lại sau ca) |
| Giáo viên | Lớp, ca, kết quả của mình | Dữ liệu giáo viên khác, khoá `service_role` |
| Mọi lỗi | Thông báo ngắn + mã lỗi | Câu SQL, đường dẫn tệp, nội dung lỗi gốc |

Mã cá nhân 4 số chỉ so ở máy chủ. Sai 5 lần thì khoá tên đó (mục 8, dòng 12).

### 10.3 Khoá bí mật

- Chỉ hai thứ được ra trình duyệt: địa chỉ Supabase và khoá `anon` (vô hại vì RLS cấm hết).
- `service_role`, khoá dịch vụ khác: chỉ ở biến môi trường máy chủ, tên **không** bắt đầu bằng `VITE_`. Khoá ký vé học sinh sinh ngẫu nhiên và nằm trong CSDL (schema `private`), không rời CSDL.
- gitleaks chặn đẩy khoá lên GitHub. Sau build, quét gói JavaScript tìm chuỗi giống khoá.
- Kho mã không chứa dữ liệu học sinh thật; dữ liệu thử là tên giả.

### 10.4 Kiểm bảo mật tự động (chạy mỗi lần build)

Đây là phần trả lời "app check thế nào":
1. **Kiểm RLS:** script liệt kê mọi bảng, bảng nào chưa bật RLS hoặc có quyền cho `anon` thì build hỏng.
2. **Kiểm chéo quyền** (dữ liệu giả, 2 giáo viên, 2 học sinh):
   - giáo viên A đọc/sửa lớp, ca, bài của giáo viên B → phải bị từ chối;
   - vé học sinh X ghi vào bài của học sinh Y → bị từ chối;
   - vé hết hạn, vé của ca đã kết thúc, gói quá hạn nộp → bị từ chối;
   - khoá `anon` gọi thẳng các bảng → không nhận được dòng nào.
3. **Kiểm rò rỉ:** gọi mọi API phía học sinh rồi quét phản hồi, nếu có đáp án, mã HS, mã cá nhân thì test hỏng. Cộng với luật chặn ở 5.4.
4. **Kiểm gói thư viện:** npm audit, osv-scanner.
5. **Trước khi dùng thật:** quét OWASP ZAP trên bản thử, và nhờ một người ngoài (thầy Thịnh) thử tấn công.

### 10.5 Dữ liệu cá nhân (Luật 91/2025, Nghị định 356/2025)

- Thu tối thiểu (4 trường ở mục 6), mục đích rõ (chỉ để kiểm tra), xoá theo năm học, có nhật ký xoá.
- Nhà trường/giáo viên là bên quyết định dữ liệu; app là bên xử lý. Cần văn bản thoả thuận xử lý dữ liệu giữa hai bên và giữa thầy Thuận với GVĐM.
- Khi vượt 100.000 người có dữ liệu thì mất phần miễn trừ cho doanh nghiệp nhỏ.
- Mã hoá khi truyền (HTTPS) và khi lưu (nhà cung cấp mã hoá ổ đĩa, bản sao lưu).
- Nhật ký máy chủ không ghi họ tên, mã cá nhân, nội dung bài làm.
- Sự cố lộ dữ liệu: có quy trình báo cơ quan quản lý và nhà trường trong thời hạn luật định (em chưa chắc thời hạn chính xác, cần người làm pháp chế xác nhận).
- **Vị trí máy chủ:** Supabase gần nhất ở Singapore, tức là chuyển dữ liệu ra nước ngoài, có thể phải làm hồ sơ đánh giá tác động chuyển dữ liệu xuyên biên giới. Phương án khác: CSDL ở nhà cung cấp trong nước. Cần chốt trước khi có dữ liệu thật.

## 10b. Giữ mã gọn: không lặp, dễ sửa, dễ thêm tính năng

| Luật | Cách giữ | Công cụ kiểm tự động |
|---|---|---|
| Một tính năng một thư mục, `index.ts` là cửa | Module khác chỉ nhập qua `index.ts` | dependency-cruiser |
| Không lặp lại chính mình (DRY) | Khuôn dữ liệu (schema) viết một lần trong `shared.ts`, dùng cho cả kiểm phía trình duyệt lẫn máy chủ. Hằng số (thời gian lưu bài, số lần sai PIN...) ở một chỗ | jscpd báo đoạn mã trùng |
| Module lõi không biết dạng câu cụ thể | Đi qua sổ đăng ký (5.1) | dependency-cruiser |
| Không để mã thừa | Xoá hàm, file, thư viện không dùng | knip |
| Dùng chung khi có từ 2 module cần | Đưa vào `shared/`, không tách vụn trước khi cần | soát khi duyệt mã |
| Mọi thay đổi có kiểm | Test riêng của dạng câu, bộ kiểm chung, kiểm bảo mật 10.4, e2e | chạy mỗi lần build, hỏng thì không triển khai |
| Mã do AI viết vẫn phải soát | Mỗi tính năng: AI viết → AI thứ hai (Codex) soát chéo → thầy Thuận đọc phần khó → test tự động qua mới gộp | quy trình |

## 11. Kết nối với GVĐM (cần thầy Thịnh)

1. **Đăng nhập:** thêm tên miền của app vào danh sách tên miền được phép của Firebase Auth GVĐM.
2. **Đọc đề:** cần một cách đọc chỉ-đọc, có kèm phiên bản hoặc thời điểm sửa để biết đề đã đổi.
   - Phương án 1: một endpoint HTTP kiểm tra token Firebase.
   - Phương án 2: luật Firestore cho phép đọc đề của chính giáo viên đó.
3. **Định dạng đề:** cần mô tả các dạng câu GVĐM đang có, để chuyển đổi đúng.
4. App **không ghi gì ngược lại** vào GVĐM.

## 12. Chưa biết, cần kiểm

- Cỡ máy CSDL cần cho 5.000 học sinh, và chi phí mỗi tháng: biết sau thử tải.
- Số học sinh thật có thể dồn cùng giờ: cần số liệu từ GVĐM (số giáo viên hoạt động, giờ cao điểm).
- Đặt máy chủ trong nước hay ở Singapore.
- Postgres hay Firestore (mục 4).

## 13. Thứ tự làm

1. Khung dữ liệu với RLS và bộ kiểm bảo mật 10.4, khuôn dạng câu với 3 dạng đầu (trắc nghiệm, đúng/sai, trả lời ngắn) và bộ kiểm tra chung, 3 lệnh nóng, thử tải kịch bản A–E. **Làm trước giao diện.**
2. Giao diện giáo viên và học sinh theo bản mẫu đã thống nhất.
3. Thử một phòng máy thật.
4. Dùng thử giữa kì II/2027.

## 14. Quyết định khi dựng khung (bản 0.5)

| Việc | Chọn | Lý do |
|---|---|---|
| Vé học sinh | `attempt.hết_hạn.mã_máy.đời_vé.HMAC-SHA256`, ký và kiểm ngay trong SQL (pgcrypto); kiểm máy + đời vé trên dòng bài đã khoá | Bí mật không rời CSDL; cho đổi máy thì đời vé tăng, mọi vé cũ (kể cả máy cũ quay lại) hết dùng |
| Đóng băng đề, chấm | Hàm edge `mo-ca`, `may-cham` dùng mã `split()`/`grade()` của dạng câu, đóng gói bằng esbuild | Một nguồn chấm điểm duy nhất cho test và máy chủ (không viết lại bằng SQL) |
| Hàng đợi chấm | Bài `da_nop` chưa chấm; máy chấm nhận mẻ bằng dấu `dang_cham_luc`, ghi điểm chỉ khi dấu còn nguyên | Hai máy chấm không chấm trùng; bài được chấm lại giữa chừng thì bỏ kết quả cũ |
| Kiểm gói lưu bài | SQL: object ≤ 64 KB, ≤ 200 câu, câu có trong đề, đúng dạng, mỗi câu ≤ 2 KB; kiểm sâu theo khuôn dạng câu khi chấm | SQL không chạy được khuôn zod; sai khuôn thì 0 điểm, không hỏng việc chấm |
| Kiểm CSDL không cần Docker | Migration thật chạy trên PGlite trong test, giả lập vai/quyền mặc định của Supabase | Máy phát triển không có Docker; vẫn chứng minh được RLS, vé, rò rỉ trước khi có project |
| Kết thúc ca | Chốt bài đang làm bằng lần lưu gần nhất; máy gửi gói cuối muộn trong 5 phút vẫn được nhận | Đúng "Chờ máy gửi bài" ở mục 7.4 |
| Xoá dữ liệu | Đề, lớp, học sinh, ca đã có bài thi thì không xoá được (khoá ngoại NO ACTION); xoá cả tài khoản giáo viên mới dọn dây chuyền | Kết quả thi không mất vì một lần bấm xoá |
| Một bài một thẻ | Trang làm bài giữ khoá `navigator.locks` theo mã bài; thẻ thứ hai chờ | Hai thẻ cùng rev sẽ làm mất câu trả lời |

Giới hạn đã biết (soát chéo 03/12/2026, chưa sửa ở vòng 001):
- Ân hạn 5 phút nhận cả câu trả lời sửa sau giờ: máy chủ không phân biệt được câu làm trước hay sau hạn (dấu giờ của máy học sinh không tin được). Cần quyết: chốt cứng tại hạn hay giữ ân hạn cho máy mất mạng.
- Danh sách tên chỉ bảo vệ bằng mã phòng 6 số; chưa giới hạn số lần tra theo nguồn. Bộ nhớ đệm danh sách ở hàm edge giữ tối đa 30 giây sau khi đóng ca.
- Vé là chuỗi mang theo được: ai chép được vé (cùng máy, còn hạn) thì gửi được bài thay. Muốn chặt hơn cần khoá riêng của phiên trình duyệt ký từng yêu cầu.

