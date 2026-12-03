<!--
Sync Impact Report
- Version change: (mẫu trống) → 1.0.0 → 1.1.0 (thêm: không chia vụn, mọi luật có kiểm tự động, thử tải trước giao diện đẹp)
- Principles: thêm mới I–VII (bản đầu tiên)
- Added sections: Ràng buộc công nghệ và vận hành; Quy trình làm việc và cổng chất lượng; Governance
- Removed sections: không
- Templates: plan/spec/tasks-template đọc constitution lúc chạy, không cần sửa
- Follow-up TODO: không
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
- Chỉ đưa vào `dung-chung/` khi có từ 2 module cần. Không chia vụn: tính năng nhỏ thì vài tệp là đủ,
  không thêm lớp trung gian khi chưa cần.

Lý do: thầy Thịnh yêu cầu dễ bảo trì, dễ mở rộng; dạng câu rải nhiều module thì thêm dạng mới dễ sót.

### II. Đáp án không bao giờ xuống máy học sinh (KHÔNG THƯƠNG LƯỢNG)

- Đề được đóng băng ở máy chủ: `split()` tách bản học sinh và bản đáp án; bản đáp án chỉ nằm
  trong CSDL và ở hàm máy chủ.
- Chấm điểm chỉ ở máy chủ (`grade()`), qua hàng đợi.
- Mã phía học sinh KHÔNG được nhập bất kỳ `server.ts`, `registry.server.ts`, module chấm điểm
  hay module đóng băng đề. dependency-cruiser chặn; sau build quét gói JS học sinh, thấy dấu hiệu
  mã máy chủ hoặc nội dung đề mẫu thì build hỏng.
- Mọi phản hồi gửi xuống học sinh không chứa đáp án, mã HS, mã cá nhân 4 số, bài của bạn khác.

Lý do: học sinh mở F12 cũng không có gì để chép; đây là lời hứa bảo mật với thầy Thịnh và nhà trường.

### III. CSDL mặc định cấm hết, mở từng cửa có kiểm

- Mọi bảng bật RLS. Vai `anon` KHÔNG có quyền nào trên bảng nào.
- Học sinh không có tài khoản, chỉ đi qua đúng 3 cửa: hàm edge `vao-phong` (cấp vé ký số ngắn
  hạn) và RPC `luu_bai`, `nop_bai` (kiểm vé ở dòng đầu tiên). Không truy vấn bảng trực tiếp.
- Giáo viên chỉ thấy và sửa dữ liệu của chính mình (`teacher_id` = người đăng nhập).
- Khoá `service_role`, khoá ký vé chỉ ở máy chủ; trình duyệt chỉ nhận địa chỉ Supabase và khoá
  `anon`. Lỗi trả về chỉ là mã lỗi ngắn, không lộ câu SQL hay lỗi gốc.
- Migration chỉ thêm, không sửa migration đã chạy.

Lý do: trình duyệt (cả giáo viên lẫn học sinh) bị coi là không đáng tin.

### IV. Dữ liệu học sinh tối thiểu, không lên mạng công khai

- Chỉ lưu 4 trường học sinh: mã HS, họ tên, lớp, mã cá nhân 4 số. Không ngày sinh, dân tộc,
  địa chỉ, điện thoại, ảnh, camera.
- Dữ liệu học sinh thật KHÔNG nằm trong mã nguồn, GitHub, test, ảnh chụp, nhật ký máy chủ.
  Dữ liệu thử luôn là tên giả.
- Dữ liệu học sinh và bài làm tự xoá sau năm học (mặc định 31/05), có nhắc xuất Excel trước.

Lý do: Luật 91/2025 và Nghị định 356/2025.

### V. Chịu tải từ thiết kế

- Trang, đề đã đóng băng, file nghe đi qua CDN; máy chủ chỉ nhận 3 lệnh nóng nhỏ.
- Mỗi học sinh chỉ ghi vào đúng một dòng `attempts` của mình; KHÔNG có bộ đếm chung trên một dòng;
  số liệu tổng tính lúc đọc.
- Không dùng realtime theo dòng; giáo viên hỏi bản tóm tắt định kỳ (10 giây).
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
- Kiểm bảo mật (ARCHITECTURE 10.4): RLS mọi bảng, chéo giáo viên A/B, vé học sinh X/Y, vé hết hạn,
  anon không đọc được gì, phản hồi phía học sinh không lọt đáp án/mã HS/PIN.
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
  Không có máy chủ dựng trang. Sau này đặt trên Cloudflare Pages; đề đã đóng băng và file nghe
  trên R2/CDN.
- Máy chủ: Supabase (Postgres + RPC + Edge Functions), truy vấn đi qua bộ gộp kết nối.
- Máy học sinh: Chrome 109 trở lên (Windows 7 phòng máy). Không dùng tính năng CSS/JS mà Chrome 109
  không có.
- Đăng nhập giáo viên tách trong một module riêng: giai đoạn đầu dùng Supabase Auth, sau đổi sang
  Firebase Auth của GVĐM mà không phải sửa module khác.
- Giao diện tiếng Việt, đơn giản, nút ≥ 44px; mọi lưu/sửa/xoá/chốt có hộp xác nhận (không dùng
  `confirm()` trình duyệt); luôn có trạng thái đang tải, lỗi, trống, mất mạng.
- Đồng bộ với GVĐM chỉ một chiều (kéo đề, lớp về), không gửi điểm ngược. Không chế độ mạng nội bộ.

## Quy trình làm việc và cổng chất lượng

- Mỗi tính năng đi theo Spec Kit: specify → clarify → plan (trỏ về ARCHITECTURE.md, không chép lại)
  → tasks → analyze → duyệt → implement. Sửa lỗi nhỏ không cần đủ quy trình.
- Mã do AI viết vẫn phải soát: AI viết → AI thứ hai (Codex) soát chéo → thầy Thuận đọc phần khó →
  test tự động qua mới gộp.
- Hỏi thầy Thuận trước khi: deploy, `git push`, tạo remote, xoá file, đổi thư viện chính,
  đổi cấu trúc, đụng dữ liệu thật.
- Không triển khai trong tuần thi; thay đổi CSDL chỉ thêm, không phá.
- Không viết chữ "thầy" trong chú thích mã; chữ trên giao diện thì được.

## Governance

- Constitution này đứng trên mọi tài liệu khác của dự án. Spec, plan, tasks, code phải tuân theo;
  `/speckit-analyze` báo vi phạm constitution là lỗi CRITICAL, phải sửa trước khi implement.
- Sửa constitution: ghi lý do, tăng phiên bản theo semver (MAJOR: bỏ/định nghĩa lại nguyên tắc;
  MINOR: thêm nguyên tắc hoặc mở rộng đáng kể; PATCH: sửa câu chữ), thầy Thuận duyệt; thay đổi
  đụng bảo mật hoặc dữ liệu học sinh thì báo thầy Thịnh.
- Mỗi lần soát mã kiểm lại 7 nguyên tắc; độ phức tạp thêm vào phải có lý do ghi trong plan.

**Version**: 1.1.0 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-03
