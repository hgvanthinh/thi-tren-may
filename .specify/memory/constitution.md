<!--
Sync Impact Report
- Version change: 2.3.0 → 2.3.1 (PATCH), 2026-12-29
- Lý do: thầy Thuận làm chung lại (mời lại vào kho 29/12/2026); bỏ các câu "khi làm chung", "tạm thời chỉ thầy Thịnh".
- Phần sửa: Quy trình (soát mã, deploy), Governance.

Bản trước: 2.2.0 → 2.3.0 (MINOR), 2026-12-22
- Lý do: đã có giáo viên, học sinh thật. Thầy Thịnh quyết giữ quyền deploy tay từng hàm (cho cả dev),
  bỏ điều kiện "chưa có học sinh thật". Thêm nguyên tắc điều khoản + bằng chứng đồng ý, hồ sơ chuyển dữ liệu ra nước ngoài.
  Từ 20/12/2026 tạm thời chỉ thầy Thịnh làm trên kho.
- Phần sửa: IV (dữ liệu học sinh), Quy trình (deploy, soát mã), Governance.

Bản trước: 2.1.0 → 2.2.0 (MINOR), 2026-12-06
- Lý do: thầy Thịnh cho phép deploy tay TỪNG HÀM theo tên trong giai đoạn thử nghiệm (thử hàm đang sửa
  không phải chờ gộp PR). Kèm: nhắn Zalo trước, không deploy khi có lớp đang thi, xong vẫn gộp PR.
- Phần sửa: Quy trình (mục deploy).

Bản trước: 2.0.0 → 2.1.0 (MINOR), 2026-12-04
- Lý do: thầy Thịnh quyết định tách hẳn khỏi GVĐM về đăng nhập: giáo viên đăng nhập Google bằng Firebase
  Auth của chính project Thi trên máy (bỏ hàm dangNhapGvdm, bỏ app Firebase thứ hai). Email giáo viên
  được nằm trong Firebase Auth (chủ project là thầy Thịnh); Firestore vẫn không chép email/SĐT.
  Bản thử miễn phí, chưa có thanh toán (sớm nhất sau 01/02/2027 mới tính).
- Phần sửa: Ràng buộc công nghệ (đăng nhập giáo viên).

Bản trước: 1.1.0 → 2.0.0 (MAJOR)
- Lý do: thầy Thịnh (chủ dự án) quyết định chuyển máy chủ từ Supabase sang Firebase (project riêng
  "Thi trên máy", vùng asia-southeast1), đăng nhập giáo viên bằng tài khoản Giáo viên Đổi mới,
  giao diện giáo viên MUI như GVĐM, thư mục core/ + features/ + pages/ như GVĐM.
- Principles định nghĩa lại: I (thư mục core/features/pages), II (chấm ngay lúc nộp ở Cloud Functions,
  bỏ hàng đợi), III (luật Firestore + Cloud Functions thay RLS/RPC), V (đề gửi một lần lúc vào phòng,
  giáo viên nghe thay đổi bằng onSnapshot), VI (kiểm luật Firestore trên trình giả lập).
- Ràng buộc công nghệ: Firebase thay Supabase; App Check và MUI chỉ ở trang giáo viên.
- Quy trình: deploy tự động khi gộp PR vào main (thầy Thịnh gộp; sửa nhỏ không liên quan dữ liệu thầy Thuận được tự gộp); đổi hạ tầng do thầy Thịnh quyết.
- Template: plan/spec/tasks-template đọc constitution lúc chạy, không cần sửa.
- specs/001: chỉ giữ spec.md (yêu cầu nghiệp vụ) và contracts/dang-cau.md; plan/tasks/contract bản Supabase đã xoá 04/12/2026.
- Lịch sử: 1.0.0 → 1.1.0 thêm không chia vụn, mọi luật có kiểm tự động, thử tải trước giao diện đẹp.
-->

# Thi trên máy Constitution

Luật gốc của app "Thi trên máy" (thi định kì trên máy tính, đi cùng giaoviendoimoi.com).
Kiến trúc chi tiết ở `docs/ARCHITECTURE.md`; file này chỉ ghi những luật không được phá.
Khi spec/plan/code mâu thuẫn với file này thì file này thắng.

## Core Principles

### I. Module theo việc, dạng câu qua sổ đăng ký

- Mỗi tính năng một thư mục, `index.ts` là cửa duy nhất; module khác chỉ nhập qua `index.ts`,
  không sửa thẳng dữ liệu của module khác.
- Mỗi dạng câu là một thư mục trong `question-types/` theo khuôn chung `_contract`
  (shared / client / server). Module lõi KHÔNG được nhập thẳng một dạng câu cụ thể và KHÔNG được
  viết `switch` theo loại câu; chỉ đi qua `registry.client.ts` / `registry.server.ts`.
- Thêm dạng câu hoặc dạng ngữ liệu (`stimuli/`) mới = thêm một thư mục + một dòng sổ đăng ký,
  không sửa module lõi.
- Thư mục như GVĐM: `core/` (constants, types, utils, services dùng chung), `features/` (mỗi việc một
  thư mục), `pages/` (giao-vien, hoc-sinh), `functions/src` (Cloud Functions). Chỉ đưa vào `core/` khi
  có từ 2 nơi cần. Không chia vụn: tính năng nhỏ thì vài tệp là đủ,
  không thêm lớp trung gian khi chưa cần.
- Logic quyết định của máy chủ viết thành hàm thuần (`functions/src/xuLy.ts`), test được không cần
  trình giả lập; tệp hàm chỉ đọc/ghi Firestore rồi gọi hàm thuần.

Lý do: thầy Thịnh yêu cầu dễ bảo trì, dễ mở rộng; dạng câu rải nhiều module thì thêm dạng mới dễ sót.

### II. Đáp án không bao giờ xuống máy học sinh (KHÔNG THƯƠNG LƯỢNG)

- Đề được đóng băng ở máy chủ (hàm `moCa`): `split()` tách bản học sinh và bản đáp án; bản đáp án
  chỉ nằm trong bộ sưu tập `dapAn` (không luật nào mở, kể cả với giáo viên) và trong Cloud Functions.
- Chấm điểm chỉ ở máy chủ (`grade()`), ngay trong lần nộp (hàm `nopBai`); chấm lỗi thì bài vẫn nộp,
  để trống điểm, giáo viên bấm "Chấm lại".
- Mã chạy trên trình duyệt (cả giáo viên lẫn học sinh) KHÔNG được nhập bất kỳ `server.ts`,
  `registry.server.ts`, module chấm điểm hay module đóng băng đề; chỉ `functions/src` được nhập. dependency-cruiser chặn; sau build quét gói JS học sinh, thấy dấu hiệu
  mã máy chủ hoặc nội dung đề mẫu thì build hỏng.
- Mọi phản hồi gửi xuống học sinh không chứa đáp án, mã HS, mã cá nhân 4 số, bài của bạn khác.

Lý do: học sinh mở F12 cũng không có gì để chép; đây là lời hứa bảo mật với thầy Thịnh và nhà trường.

### III. Firestore mặc định cấm hết, mở từng cửa có kiểm

- `firestore.rules` mặc định cấm; mở từng đường dẫn, kiểm đủ khoá và kiểu từng trường. Không có
  cửa nào cho người chưa đăng nhập.
- Học sinh không có tài khoản, KHÔNG chạm Firestore trực tiếp; chỉ đi qua đúng 3 Cloud Functions:
  `vaoPhong` (cấp vé HMAC ngắn hạn), `luuBai`, `nopBai` (kiểm vé đầu tiên, ghi trong giao dịch).
- Giáo viên đọc/ghi lớp, học sinh, đề dưới `giaoVien/{uid}` của chính mình; ca thi, bài làm chỉ
  ĐỌC được khi `gvId` = mình. Mọi việc ghi ca/bài làm (mở ca, mở khoá, kết thúc, chấm) đi qua
  Cloud Functions có kiểm chủ.
- Khoá ký vé ở Secret Manager (`KHOA_KY_VE`); không có tệp khoá tài khoản dịch vụ (service account
  JSON) trong repo hay máy dev. Trình duyệt chỉ nhận cấu hình web công khai. Lỗi trả về chỉ là mã
  lỗi ngắn, không lộ lỗi gốc.
- Hàm của giáo viên bật App Check (reCAPTCHA) khi chạy thật; hàm của học sinh không (máy phòng máy).
- Đổi khuôn dữ liệu chỉ thêm trường, không đổi nghĩa trường đã có.

Lý do: trình duyệt (cả giáo viên lẫn học sinh) bị coi là không đáng tin.
Không bao giờ dùng chung project Firebase với GVĐM (nhiều tài khoản thật, có thanh toán).

### IV. Dữ liệu học sinh tối thiểu, không lên mạng công khai

- Chỉ lưu 4 trường học sinh: mã HS, họ tên, lớp, mã cá nhân 4 số. Không ngày sinh, dân tộc,
  địa chỉ, điện thoại, ảnh, camera.
- Dữ liệu học sinh thật KHÔNG nằm trong mã nguồn, GitHub, test, ảnh chụp, nhật ký máy chủ.
  Dữ liệu thử luôn là tên giả.
- Dữ liệu học sinh và bài làm tự xoá sau năm học (mặc định 31/05), có nhắc xuất Excel trước.
  (Chưa làm; Thông tư 08/2025 bắt lưu bài kiểm tra định kỳ 2 năm: cần quyết lại, xem ARCHITECTURE mục 12.)
- Không thu email, SĐT của học sinh hay phụ huynh.
- Giáo viên đồng ý điều khoản (bản hiện hành) trước khi dùng; bằng chứng do hàm ghi bằng giờ máy chủ, giáo viên
  không tự sửa được. Sửa điều khoản, chính sách hay cam kết thì tăng phiên bản để giáo viên đồng ý lại.
- Dữ liệu lưu ở Singapore là chuyển ra nước ngoài: phải có hồ sơ đánh giá tác động (Điều 20 Luật 91/2025).

Lý do: Luật 91/2025 và Nghị định 356/2025.

### V. Chịu tải từ thiết kế

- Trang và file nghe đi qua CDN; máy chủ chỉ nhận 3 lệnh nóng nhỏ. Bản học sinh của đề gửi kèm
  `vaoPhong` MỘT lần, giữ trong IndexedDB theo mã băm; vào lại mà máy đã có đúng bản thì không gửi lại.
- Mỗi học sinh chỉ ghi vào đúng một tài liệu `baiLam/{caId}_{hsId}` của mình; KHÔNG có bộ đếm chung
  trên một tài liệu; số liệu tổng tính lúc đọc (trên máy giáo viên).
- Giáo viên theo dõi bằng `onSnapshot` trên bài làm của một ca: Firestore chỉ tính lượt đọc cho tài
  liệu vừa đổi, không phải hỏi lại cả ca mỗi 10 giây.
- Lưu trên máy học sinh trước (IndexedDB), gửi sau; `rev` chặn gói cũ đè gói mới; nộp bài
  idempotent; mọi phản hồi kèm giờ máy chủ, hạn nộp do máy chủ giữ.
- Thử tải (kịch bản A) đi trước giao diện đẹp; chưa qua kịch bản A (500 HS) thì không cho trường
  nào dùng thật.

Lý do: thi dồn đầu tiết, nhiều trường cùng giờ; "chạy thử thì ổn, đông người thì vỡ".

### VI. Kiểm tự động là cổng

- `npm test`, lint (gồm dependency-cruiser) và build phải qua trước khi gộp.
- Bộ kiểm tra chung `_contract` chạy cho MỌI dạng câu: bản học sinh không chứa đáp án, bỏ trống
  0 điểm, chấm hai lần như nhau, điểm không vượt tối đa, xáo cùng hạt giống ra cùng thứ tự,
  gói sai khuôn bị từ chối mà không làm hỏng việc chấm.
- Kiểm bảo mật (ARCHITECTURE 10.4): luật Firestore trên trình giả lập (`tests/firebase`: chéo giáo
  viên A/B, chưa đăng nhập không đọc được gì, `dapAn`/`phong` đóng với mọi người), vé học sinh
  sai/hết hạn/máy khác (`functions/src/*.test.ts`), phản hồi phía học sinh không lọt đáp án/mã HS/PIN,
  gói JS học sinh không có Firebase SDK/MUI/mã máy chủ (`scripts/quet-goi.mjs`).
- Mọi luật trong constitution này phải có test hoặc công cụ tự kiểm; luật chưa kiểm được tự động
  thì ghi rõ trong plan là kiểm tay.
- Tính năng mới đi kèm test; lỗi sửa đi kèm test tái hiện.

Lý do: một người vận hành, không có đội QA; máy phải tự bắt lỗi.

### VII. Gọn, không lặp

- Viết ít mã nhất đủ làm đúng việc; không thêm tính năng, tuỳ chọn, lớp trừu tượng, thư viện
  khi chưa cần.
- Khuôn dữ liệu (schema) viết một lần trong `shared.ts`, dùng cho cả hai phía; hằng số
  (chu kỳ lưu bài, số lần sai PIN, thời gian ân hạn...) ở một chỗ.
- Mã thừa bị xoá (knip), mã trùng bị báo (jscpd).

## Ràng buộc công nghệ và vận hành

- Front-end: trang tĩnh Vite + React + TypeScript, hai lối vào tách riêng (giáo viên, học sinh).
  Không có máy chủ dựng trang. Đặt trên Cloudflare Pages; file nghe trên R2/CDN.
- Máy chủ: Firebase project riêng "Thi trên máy" (Firestore + Cloud Functions thế hệ 2, Node 24),
  vùng `asia-southeast1`. Chủ project là thầy Thịnh; dev được cấp quyền theo vai (IAM) bằng tài khoản
  Google của mình, không nhận tệp khoá.
- Trang giáo viên: MUI (cùng bản chính với GVĐM, màu GVĐM) + Firebase JS SDK + App Check.
  Trang học sinh: KHÔNG MUI, KHÔNG Firebase SDK (gọi hàm bằng `fetch`), CSS thuần; dependency-cruiser
  và `quet-goi` chặn.
- Máy học sinh: Chrome 109 trở lên (Windows 7 phòng máy). Không dùng tính năng CSS/JS mà Chrome 109
  không có.
- Đăng nhập giáo viên gom trong `features/dang-nhap`: đăng nhập Google bằng Firebase Auth của chính
  project Thi trên máy. Không đăng ký riêng, không mật khẩu riêng. Email chỉ nằm trong Firebase Auth;
  Firestore không lưu email/SĐT giáo viên. App không dùng project GVĐM cho việc gì.
- Giao diện tiếng Việt, đơn giản, nút ≥ 44px; mọi lưu/sửa/xoá/chốt có hộp xác nhận (không dùng
  `confirm()` trình duyệt); luôn có trạng thái đang tải, lỗi, trống, mất mạng.
- Đồng bộ với GVĐM chỉ một chiều (kéo đề, lớp về), không gửi điểm ngược. Không chế độ mạng nội bộ.

## Quy trình làm việc và cổng chất lượng

- Mỗi tính năng đi theo Spec Kit: specify → clarify → plan (trỏ về ARCHITECTURE.md, không chép lại)
  → tasks → analyze → duyệt → implement. Sửa lỗi nhỏ không cần đủ quy trình.
- Mã do AI viết vẫn phải soát: AI viết → AI thứ hai (Codex) soát chéo → thầy Thuận đọc phần khó →
  test tự động qua mới gộp.
- Hỏi thầy Thịnh (chủ dự án, chủ tài khoản Firebase và Cloudflare) trước khi: đổi hạ tầng,
  đổi thư viện chính, đổi cấu trúc, đụng dữ liệu thật. Không push thẳng lên `main`; mọi thay đổi
  vào `main` qua Pull Request, GitHub tự kiểm (lint, test, build) trên mỗi PR.
- Gộp PR vào `main` (thầy Thịnh gộp; sửa nhỏ không liên quan dữ liệu thầy Thuận được tự gộp, 30/12/2026) là đồng ý deploy: GitHub Actions tự deploy luật Firestore/hàm
  khi các phần đó đổi (đăng nhập Google Cloud không tệp khoá, chỉ nhánh `main`); Cloudflare Pages tự build trang.
- Được deploy tay một hàm đang sửa (`firebase deploy --only functions:<tenHam>`; thầy Thịnh và dev),
  kể cả khi đã có học sinh thật: nhắn Zalo cho người kia trước, không deploy khi có lớp đang thi, xong vẫn
  mở PR và gộp. Không deploy tay cả bộ hàm hay luật Firestore.
- Không triển khai trong tuần thi; thay đổi khuôn dữ liệu chỉ thêm, không phá.
- Không viết chữ "thầy" trong chú thích mã; chữ trên giao diện thì được.

## Governance

- Constitution này đứng trên mọi tài liệu khác của dự án. Spec, plan, tasks, code phải tuân theo;
  `/speckit-analyze` báo vi phạm constitution là lỗi CRITICAL, phải sửa trước khi implement.
- Sửa constitution: ghi lý do, tăng phiên bản theo semver (MAJOR: bỏ/định nghĩa lại nguyên tắc;
  MINOR: thêm nguyên tắc hoặc mở rộng đáng kể; PATCH: sửa câu chữ), thầy Thịnh duyệt, báo dev.
- Mỗi lần soát mã kiểm lại 7 nguyên tắc; độ phức tạp thêm vào phải có lý do ghi trong plan.

**Version**: 2.3.1 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-29
