# Feature Specification: Vòng thi tối thiểu (mở ca → làm bài → nộp → điểm)

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution và `docs/ARCHITECTURE.md` (bản mới nhất; cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Chỗ nào nhắc Supabase, Postgres, RLS, RPC, edge function: bỏ qua, làm theo ARCHITECTURE. Phần yêu cầu nghiệp vụ (FR, SC) vẫn giữ. Plan, tasks, research, data-model và các contract bản Supabase đã xoá ngày 04/12/2026 (còn trong lịch sử Git); vòng này đã làm xong, không chạy lại `/speckit-implement` cho nó.

**Feature Branch**: `001-vong-thi-toi-thieu`

**Created**: 2026-12-03

**Status**: Draft

**Input**: Bước 1 của mục 13 trong `docs/ARCHITECTURE.md`: dựng khung app thật đi trọn một vòng thi:
giáo viên đăng nhập, tạo đề mẫu, nhập lớp giả, mở ca; học sinh vào phòng, làm bài (lưu trên máy +
gửi định kỳ), nộp; giáo viên theo dõi và xem điểm. Kèm khuôn 3 dạng câu đầu (trắc nghiệm,
đúng/sai 4 ý, trả lời ngắn), bộ kiểm tra chung, kiểm bảo mật 10.4 và kịch bản thử tải A (500 HS).

## Clarifications

### Session 2026-12-03

- Q: Giáo viên đăng nhập tạm bằng cách nào? → A: Một nút "Vào bằng tài khoản demo" (không mật khẩu); đăng nhập Google làm sau, rồi chuyển sang đăng nhập GVĐM. *(Đã đổi 04/12/2026: bỏ tài khoản demo và bỏ đăng nhập GVĐM; giáo viên đăng nhập Google bằng Firebase Auth của chính project `thi-tren-may`, xem FR-010.)*
- Q: Máy học sinh hỏng giữa giờ, chuyển sang máy khác thì sao? → A: Giáo viên mở khoá tên đó, học sinh vào trên máy mới và làm tiếp từ bài đã gửi lên máy chủ.
- Q: Có làm cộng giờ trong vòng này không? → A: Không, để tính năng sau.
- Q: Bảng điểm theo thang nào? → A: Quy về thang 10, kèm điểm thô để đối chiếu.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Học sinh làm và nộp một bài thi trọn vẹn (Priority: P1)

Giáo viên đã có một ca thi đang mở. Học sinh mở trang thi, nhập mã phòng, tìm và chọn tên mình,
nhập mã cá nhân 4 số, làm bài gồm các câu trắc nghiệm, đúng/sai 4 ý, trả lời ngắn (có thể kèm đoạn
đọc hiểu hoặc file nghe), rồi nộp và nhận biên nhận. Bài được lưu ngay trên máy và gửi lên máy chủ
định kỳ, nên rớt mạng hay tải lại trang không mất câu đã làm.

**Why this priority**: Đây là lý do app tồn tại. Không có vòng này thì không có gì để thử tải,
không có gì để kiểm bảo mật.

**Independent Test**: Tạo sẵn một ca thi bằng dữ liệu giả (không cần giao diện giáo viên), cho một
học sinh giả vào phòng, trả lời đủ ba dạng câu, nộp; kiểm biên nhận hiện ra và bài làm trên máy chủ
khớp đúng những gì đã chọn.

**Acceptance Scenarios**:

1. **Given** một ca đang mở với mã phòng hợp lệ, **When** học sinh nhập mã phòng, **Then** thấy
   danh sách họ tên của lớp (không thấy mã HS, mã cá nhân, điểm) và tên nào đang thi ở máy khác
   thì bị mờ kèm ghi chú.
2. **Given** học sinh đã chọn tên, **When** nhập đúng mã cá nhân, **Then** vào được bài thi, thấy
   đồng hồ đếm ngược theo giờ máy chủ và các câu đã xáo theo riêng mình.
3. **Given** học sinh nhập sai mã cá nhân 5 lần, **When** thử lần thứ 6, **Then** tên đó bị khoá,
   học sinh được báo "gọi giáo viên mở khoá".
4. **Given** học sinh đang làm bài, **When** chọn/sửa một câu, **Then** câu trả lời được lưu ngay
   trên máy và trạng thái hiện "Đã lưu lên máy chủ HH:MM:SS" sau lần gửi kế tiếp.
5. **Given** máy mất mạng giữa giờ, **When** học sinh tiếp tục làm, **Then** không bị chặn màn hình,
   thấy "Mất mạng · N thay đổi lưu trên máy, cứ làm tiếp"; có mạng lại thì tự gửi.
6. **Given** học sinh tải lại trang (F5) hoặc trình duyệt tắt rồi mở lại trên cùng máy, **When**
   vào lại đúng ca, **Then** thấy lại mọi câu đã làm.
7. **Given** học sinh bấm Nộp, **When** còn câu chưa làm hoặc đúng/sai mới làm dở, **Then** hộp xác
   nhận liệt kê các câu đó trước khi nộp thật.
8. **Given** học sinh đã nộp, **When** bấm Nộp lại (mạng chậm, bấm nhiều lần), **Then** nhận đúng
   biên nhận cũ, không tạo bài nộp thứ hai.
9. **Given** hết giờ, **When** học sinh chưa nộp, **Then** máy tự nộp (trễ ngẫu nhiên 0–30 giây).
10. **Given** nộp lúc mất mạng, **When** chưa gửi được, **Then** hiện "Bài đã nộp trên máy, đang chờ
    mạng để gửi", dặn không tắt máy; có mạng thì tự gửi và hiện biên nhận.

---

### User Story 2 - Giáo viên chuẩn bị và mở ca thi (Priority: P2)

Giáo viên đăng nhập, tạo một đề mẫu (gồm đủ ba dạng câu và một đoạn đọc hiểu), nhập một lớp giả
(dán danh sách mã HS + họ tên, app tự sinh mã cá nhân 4 số), chọn đề + lớp + thời lượng + mức khoá
khi rời màn hình rồi mở ca, nhận mã phòng để đọc cho học sinh.

**Why this priority**: Không có bước này thì học sinh không có ca để vào; nhưng có thể thay tạm
bằng dữ liệu tạo sẵn khi thử Story 1, nên xếp sau.

**Independent Test**: Đăng nhập bằng tài khoản giáo viên thử, tạo đề mẫu, nhập lớp giả 5 học sinh,
mở ca; kiểm mã phòng hiện ra, đề đã đóng băng (sửa đề gốc sau đó không làm đổi đề của ca).

**Acceptance Scenarios**:

1. **Given** giáo viên chưa đăng nhập, **When** mở trang giáo viên, **Then** chỉ thấy màn đăng nhập với nút
   đăng nhập Google; đăng nhập xong là vào được.
2. **Given** giáo viên đã đăng nhập, **When** bấm "Tạo đề mẫu", **Then** có một đề mới gồm trắc nghiệm,
   đúng/sai 4 ý, trả lời ngắn và một đoạn đọc hiểu.
3. **Given** giáo viên dán danh sách "Mã HS ⇥ Họ tên" cho lớp mới, **When** lưu (qua hộp xác nhận),
   **Then** lớp có đủ học sinh, mỗi em một mã cá nhân 4 số; dòng lỗi (thiếu tên, trùng mã) được báo
   rõ, không lưu nửa vời.
4. **Given** đã có đề và lớp, **When** mở ca, **Then** nhận mã phòng không trùng với ca nào đang mở,
   đề được đóng băng thành bản học sinh (không đáp án) và bản đáp án.
5. **Given** ca đã mở, **When** giáo viên sửa đề gốc, **Then** học sinh trong ca vẫn làm bản đã đóng băng.

---

### User Story 3 - Giáo viên theo dõi phòng thi và xem điểm (Priority: P3)

Trong giờ thi giáo viên xem sơ đồ phòng: ai chưa vào, đang làm (số câu đã làm), đã nộp, mất kết nối,
rời màn hình mấy lần; mở khoá học sinh bị khoá; kết thúc ca. Sau đó xem bảng điểm từng học sinh.

**Why this priority**: Cần để đi trọn vòng và để giáo viên tin hệ thống; nhưng bài và điểm vẫn đúng
dù màn theo dõi chưa có.

**Independent Test**: Với một ca có vài học sinh giả đang làm/đã nộp, mở màn theo dõi, kiểm số liệu
khớp trạng thái thật; kết thúc ca; mở bảng điểm, kiểm điểm khớp bảng ví dụ chấm.

**Acceptance Scenarios**:

1. **Given** ca đang mở, **When** giáo viên ở màn theo dõi, **Then** số liệu tự cập nhật khoảng mỗi 10 giây.
2. **Given** một máy quá 60 giây không gửi gói nào, **When** giáo viên nhìn sơ đồ, **Then** máy đó hiện
   "Mất kết nối" (bài vẫn lưu).
3. **Given** học sinh bị khoá (sai mã 5 lần hoặc rời màn hình quá mức), **When** giáo viên bấm Mở khoá
   (qua hộp xác nhận), **Then** học sinh làm tiếp, bài giữ nguyên, việc mở khoá được ghi nhật ký.
4. **Given** giáo viên bấm "Kết thúc ca" (qua hộp xác nhận), **When** còn học sinh đang làm, **Then**
   bài của các em được chốt bằng lần lưu gần nhất; máy chưa gửi được hiện "Chờ máy gửi bài".
5. **Given** bài đã nộp, **When** giáo viên mở bảng điểm, **Then** thấy điểm từng học sinh (có thể hiện
   "đang chấm" vài giây); điểm đúng/sai 4 ý theo bậc 0 / 0,1 / 0,25 / 0,5 / 1 của số ý đúng.

---

### User Story 4 - Hệ thống tự chứng minh an toàn và chịu tải (Priority: P4)

Người phát triển (và thầy Thịnh khi soát) chạy một lệnh để biết: không dạng câu nào lộ đáp án, mã phía
học sinh không chứa mã máy chủ, mọi bảng bị khoá với người lạ, giáo viên A không đụng được dữ liệu
giáo viên B, vé học sinh X không ghi được bài học sinh Y. Có sẵn kịch bản thử tải 500 học sinh.

**Why this priority**: Là cổng chất lượng bắt buộc theo constitution (VI) nhưng không phải tính năng
người dùng cuối nhìn thấy.

**Independent Test**: Chạy bộ test; cố ý thêm một dạng câu lộ đáp án hoặc một bảng không bật RLS thì
test phải hỏng.

**Acceptance Scenarios**:

1. **Given** một dạng câu mới thêm vào sổ đăng ký, **When** chạy bộ kiểm tra chung, **Then** dạng đó tự
   được kiểm đủ các luật chung mà không phải viết thêm test chung.
2. **Given** mã phía học sinh nhập một file máy chủ, **When** chạy lint/build, **Then** build hỏng.
3. **Given** cơ sở dữ liệu đã áp đủ thay đổi, **When** chạy kiểm bảo mật, **Then** mọi ca chéo quyền
   (giáo viên A/B, vé X/Y, vé hết hạn, ca đã kết thúc, gói quá hạn, người lạ đọc bảng) đều bị từ chối và
   mọi phản hồi phía học sinh không chứa đáp án, mã HS, mã cá nhân.

### Edge Cases

- Hai máy cùng chọn một tên: máy thứ hai bị báo "tên đang thi ở máy khác", giáo viên mở khoá.
- Gói lưu đến trễ hoặc trùng (số phiên bản cũ hơn): bị bỏ qua, không đè bài mới.
- Đồng hồ máy học sinh sai giờ: đếm ngược theo giờ máy chủ.
- Gói trả lời sai khuôn, quá lớn, câu không có trong đề: bị từ chối, không làm hỏng việc chấm.
- Học sinh gửi bài sau hạn: nhận đến hạn + 5 phút; quá thì từ chối với mã lỗi ngắn.
- Vé hết hạn hoặc ca đã kết thúc: lưu/nộp bị từ chối, học sinh thấy thông báo ngắn tiếng Việt.
- Trả lời ngắn khác chữ hoa/thường, thừa khoảng trắng: vẫn được chấm đúng.
- Giáo viên thêm cách viết được chấp nhận cho câu trả lời ngắn sau ca: bài của ca được chấm lại.
- Đề có câu nghe: giới hạn số lần nghe, tải trước khi bắt đầu.
- Mã phòng nhập sai hoặc ca chưa mở/đã đóng: báo rõ, không lộ thông tin ca khác.

## Requirements *(mandatory)*

### Functional Requirements

**Dạng câu và đề**

- **FR-001**: Hệ thống MUST hỗ trợ ba dạng câu: trắc nghiệm 1 đáp án (2–6 phương án), đúng/sai 4 ý
  (chấm theo số ý đúng: 0 ý 0%, 1 ý 10%, 2 ý 25%, 3 ý 50%, 4 ý 100%), trả lời ngắn (so sau khi chuẩn hoá: bỏ khoảng trắng thừa, không phân biệt hoa/thường,
  thống nhất dấu nháy).
- **FR-002**: Mỗi câu thuộc một nhóm; nhóm có thể gắn một ngữ liệu (đoạn đọc hoặc file nghe có giới hạn
  số lần nghe).
- **FR-003**: Mở ca MUST đóng băng đề: bản học sinh không chứa bất kỳ thông tin nào về đáp án; bản đáp án
  chỉ ở máy chủ; đề đã đóng băng không đổi.
- **FR-004**: Phương án/câu MUST được xáo theo hạt giống riêng của từng học sinh; câu trả lời luôn ghi
  theo thứ tự gốc.
- **FR-005**: Thêm một dạng câu mới MUST chỉ cần thêm một thư mục và một dòng đăng ký; bộ kiểm tra chung
  tự chạy cho dạng đó.

**Giáo viên**

- **FR-010**: Giáo viên MUST đăng nhập trước khi dùng, bằng tài khoản Google qua Firebase Auth của chính
  project `thi-tren-may` (không dùng project GVĐM, không có tài khoản demo). Không đăng ký riêng.
  Cách đăng nhập nằm gọn trong một module (`features/dang-nhap`).
- **FR-011**: Giáo viên MUST tạo được đề mẫu bằng một nút (dữ liệu giả có sẵn).
- **FR-012**: Giáo viên MUST tạo lớp và nhập học sinh bằng cách dán danh sách (Mã HS, Họ tên); app sinh
  mã cá nhân 4 số; chỉ lưu 4 trường (mã HS, họ tên, lớp, mã cá nhân).
- **FR-013**: Giáo viên MUST mở ca với: đề, lớp, thời lượng (phút), số lần rời màn hình thì khoá
  (3, 5 hoặc chỉ cảnh báo), số lần được nghe file nghe, có cho học sinh xem điểm sau khi nộp hay không; nhận mã phòng.
- **FR-014**: Giáo viên MUST thấy bản tóm tắt phòng thi tự cập nhật khoảng 10 giây/lần: chưa vào,
  đang làm (số câu đã làm), đã nộp, mất kết nối (>60 giây im lặng), số lần rời màn hình, bị khoá.
- **FR-015**: Giáo viên MUST mở khoá học sinh, kết thúc ca; mọi thao tác này qua hộp xác nhận và được
  ghi nhật ký.
- **FR-016**: Giáo viên MUST xem bảng điểm từng học sinh của ca, quy về thang 10 (kèm điểm thô).
- **FR-017**: Giáo viên MUST chỉ thấy và thao tác dữ liệu của chính mình.

**Học sinh**

- **FR-020**: Học sinh vào phòng bằng mã phòng → chọn tên → mã cá nhân 4 số; không có tài khoản.
- **FR-021**: Danh sách tên chỉ gồm họ tên và cờ "đang thi ở máy khác".
- **FR-022**: Sai mã cá nhân 5 lần thì khoá tên đó trong ca; không giới hạn theo địa chỉ mạng.
- **FR-023**: Một tên chỉ thi trên một máy tại một thời điểm; vào lại trên cùng máy thì làm tiếp. Đổi máy
  (máy hỏng) chỉ được sau khi giáo viên mở khoá tên đó; máy mới nhận lại bài đã có trên máy chủ.
- **FR-024**: Mỗi thay đổi lưu ngay trên máy; cứ khoảng 20 giây gửi các thay đổi lên máy chủ; máy chủ
  có thể bảo máy chờ lâu hơn (10–60 giây) khi quá tải; máy gửi lại theo khoảng chờ tăng dần có ngẫu nhiên.
- **FR-025**: Hiện trạng thái mạng: đã lưu lúc mấy giờ / mạng chậm đang gửi lại N thay đổi / mất mạng
  N thay đổi lưu trên máy.
- **FR-026**: Nộp bài idempotent; biên nhận chỉ hiện khi máy chủ xác nhận; hết giờ tự nộp với trễ
  ngẫu nhiên 0–30 giây; máy chủ nhận bài đến hạn + 5 phút.
- **FR-027**: Ghi nhận rời màn hình (đổi tab/cửa sổ, thoát toàn màn hình), cảnh báo học sinh; khoá bài
  khi vượt mức giáo viên chọn (không tự nộp).
- **FR-028**: Chặn bôi đen, sao chép, dán, chuột phải, in, F12/Ctrl+U trên trang làm bài (rào chắn,
  không phải bảo mật chính).
- **FR-029**: Biên nhận gồm mã biên nhận và số câu đã làm; điểm chỉ hiện khi giáo viên bật cho xem.

**Chấm điểm**

- **FR-030**: Chấm ở máy chủ, qua hàng đợi theo mẻ; trang kết quả có thể hiện "đang chấm".
- **FR-031**: Chấm theo đúng phiên bản khuôn dạng câu ghi trong đề đã đóng băng.
- **FR-032**: Thêm cách viết được chấp nhận cho câu trả lời ngắn thì chấm lại cả ca.

**Bảo mật và dữ liệu**

- **FR-040**: Người lạ (không đăng nhập, không vé) không đọc/ghi được bất kỳ bảng nào.
- **FR-041**: Học sinh chỉ đi qua 3 cửa: vào phòng (cấp vé ký số có hạn), lưu bài, nộp bài; vé chỉ ghi
  được đúng bài của mình.
- **FR-042**: Mọi lỗi trả về là thông báo ngắn + mã lỗi; không lộ chi tiết kỹ thuật.
- **FR-043**: Dữ liệu thử chỉ là tên giả; không có dữ liệu học sinh thật trong kho mã.
- **FR-044**: Có lệnh kiểm bảo mật tự động theo ARCHITECTURE 10.4 (mục 1–3) và luật chặn 5.4.
- **FR-045**: Có kịch bản thử tải A (500 học sinh: vào phòng, gửi lưu 20 giây/lần, nộp) sẵn sàng chạy.

### Key Entities *(include if feature involves data)*

- **Giáo viên**: người dùng đăng nhập; định danh theo uid Firebase Auth của project `thi-tren-may`; tên, trường.
- **Lớp**: của một giáo viên, trong một năm học; tên lớp.
- **Học sinh**: thuộc một lớp; mã HS (chữ), họ tên, mã cá nhân 4 số. Không gì thêm.
- **Đề**: của một giáo viên; danh sách nhóm câu (ngữ liệu + câu thuộc dạng bất kỳ, mỗi câu ghi dạng và
  phiên bản khuôn); có thể có nguồn GVĐM và phiên bản.
- **Đề đóng băng**: bản học sinh + bản đáp án + mã băm; không đổi sau khi tạo.
- **Ca thi**: một đề đóng băng + một lớp; mã phòng, giờ bắt đầu, thời lượng, cài đặt, trạng thái.
- **Bài làm**: một học sinh trong một ca; máy, hạt giống xáo, hạn nộp, câu trả lời theo mã câu, số
  phiên bản, trạng thái, số lần sai mã, số lần rời màn hình, biên nhận, điểm.
- **Sự việc**: rời màn hình, mất mạng, mở khoá, kết thúc ca…; chỉ thêm, không sửa.
- **Cách viết được chấp nhận**: thêm cho một câu trả lời ngắn trong một ca.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Một giáo viên mới đi từ đăng nhập → tạo đề mẫu → nhập lớp 5 em → mở ca trong dưới 5 phút.
- **SC-002**: Học sinh từ lúc nhập mã phòng đến khi thấy câu 1 trong dưới 30 giây trên mạng trường.
- **SC-003**: 0 câu trả lời bị mất khi rớt mạng, tải lại trang hoặc máy chủ chậm (kiểm bằng đối chiếu
  câu đã chọn với bài trên máy chủ sau khi nộp).
- **SC-004**: 100% các ca chéo quyền trong bộ kiểm bảo mật bị từ chối; 0 lần phản hồi phía học sinh chứa
  đáp án, mã HS hoặc mã cá nhân.
- **SC-005**: Bảng điểm khớp 100% với bảng ví dụ chấm của từng dạng câu.
- **SC-006**: Kịch bản thử tải A (500 học sinh) sẵn sàng chạy bằng một lệnh, với ngưỡng đạt: vào phòng
  < 1 giây, lưu < 0,5 giây, nộp < 1 giây (p95), lỗi sau thử lại < 0,1%.
- **SC-007**: Trang làm bài chạy được trên Chrome 109.

## Assumptions

- Chưa có project Supabase của thầy Thịnh; vòng thi chạy trên project dev riêng (`thi-tren-may-dev`,
  Singapore) do thầy Thuận tự tạo, rồi chuyển sang sau. Phần không cần máy chủ (chấm, khuôn dạng câu,
  luật chặn, kiểm CSDL trên Postgres chạy trong máy) chạy được trước.
- Không có tài khoản demo: cả môi trường thử lẫn thật đều đăng nhập Google. Thử trên máy thì dùng
  bộ giả lập (project giả `demo-thi-tren-may`).
- Cộng giờ (cả ca hoặc từng em) để tính năng sau; hạn nộp vẫn do máy chủ giữ để thêm sau dễ.
- Chưa kéo đề từ GVĐM, chưa nhập Excel CSDL ngành, chưa xuất Excel, chưa in đề giấy dự phòng: thuộc
  tính năng sau. Đề trong vòng này là đề mẫu tạo sẵn; lớp là danh sách dán vào.
- Dòng chữ cảnh báo AI và dấu chìm (mục 8b) để tính năng sau; vòng này có ghi nhận rời màn hình, khoá
  sau N lần và chặn sao chép.
- Đề đã đóng băng tạm phát từ kho tệp công khai của Supabase (có mã băm trong đường dẫn), sau chuyển
  R2/CDN.
- Giao diện bám bản mẫu đã duyệt (`docs/ban-mau/index.html`), chỉ làm đủ màn cho một vòng.
- Thử tải chỉ viết kịch bản, chưa chạy (cần máy cloud và project thật).
