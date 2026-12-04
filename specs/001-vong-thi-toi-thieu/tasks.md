---

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution 2.0.0 và `docs/ARCHITECTURE.md` bản 0.6 (cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Phần yêu cầu nghiệp vụ vẫn giữ.
description: "Danh sách việc: vòng thi tối thiểu"
---

# Tasks: Vòng thi tối thiểu

**Input**: `specs/001-vong-thi-toi-thieu/` (plan, spec, research, data-model, contracts, quickstart)

**Tests**: BẮT BUỘC (constitution VI): mỗi phần có test; test viết cùng hoặc trước phần mã nó kiểm.

**Format**: `[ID] [P?] [Story] Mô tả` — `[P]` chạy song song được (khác tệp, không phụ thuộc).

## Phase 1: Setup

- [x] T001 Khởi tạo git cục bộ nhánh `main` (không remote, không push) trong `D:\CLAUDE\CODE\thi-tren-may`
- [x] T002 `package.json` + cài React, Vite, supabase-js, zod, vitest, eslint, dependency-cruiser, PGlite, esbuild, supabase CLI
- [x] T003 [P] `tsconfig.json`, `vite.config.ts` (2 lối vào, target `chrome109`, manifest), `eslint.config.js`, `.gitignore` (có `.env.local`), `.env.example`
- [x] T004 Đổi nhánh sang `001-vong-thi-toi-thieu`; commit đầu tiên (docs + specs + cấu hình)
- [x] T005 [P] `index.html`, `thi.html`, `src/main-giao-vien.tsx`, `src/main-hoc-sinh.tsx` rỗng chạy được `npm run build`
- [x] T006 [P] `src/dung-chung/giao-dien.css` chép khối CSS bản mẫu (research R10); `src/dung-chung/hang-so.ts` (20 s lưu, 10–60 s chờ, 5 lần sai mã, 5 phút ân hạn, 10 s theo dõi, 60 s mất kết nối)
- [x] T007 [P] `supabase/config.toml` (`npx supabase init`), `supabase/functions/_shared/cors.ts`

## Phase 2: Foundational (chặn mọi story)

**Khuôn dạng câu**
- [x] T010 `src/question-types/_contract/types.ts` theo `contracts/dang-cau.md`
- [x] T011 [P] `src/question-types/trac-nghiem/{shared.ts,server.ts,client.tsx,viDu.ts,trac-nghiem.test.ts}`
- [x] T012 [P] `src/question-types/dung-sai/{…}` chấm bậc 0/0,1/0,25/0,5/1 (FR-001), không xáo ý
- [x] T013 [P] `src/question-types/tra-loi-ngan/{…}` + chuẩn hoá (NFC, trim, gộp khoảng trắng, chữ thường, nháy), `viet` ≤ 100 ký tự
- [x] T014 `src/question-types/registry.server.ts`, `registry.client.ts`
- [x] T015 `src/question-types/_contract/contract.test.ts`: 7 luật trong `contracts/dang-cau.md`, lặp qua sổ đăng ký
- [x] T016 [P] `src/stimuli/{index.ts,passage/,audio/}` (audio: đếm lượt nghe, tải trước)

**Luật chặn (ARCHITECTURE 5.4, 10b)**
- [x] T017 `.dependency-cruiser.cjs`: (1) front-end (`src/app`, `src/main-*`, `src/stimuli`, `src/modules/{lam-bai,bao-mat,dang-nhap,lop-hoc,theo-doi}`, `registry.client`, `*/client.tsx`) không nhập `*/server.ts`, `registry.server`, ``src/modules/cham-diem`, `src/modules/de-thi` (hai module chỉ chạy ở máy chủ); (2) `src/modules`, `src/app` không nhập thẳng dạng câu cụ thể; (3) chỉ nhập module qua `index.ts`
- [x] T018 `tests/quy-tac/chan.test.ts`: tạo tệp vi phạm tạm → dependency-cruiser phải báo lỗi (chứng minh luật có tác dụng)
- [x] T019 `scripts/quet-goi.mjs`: theo `dist/.vite/manifest.json` gom chunk của `thi.html`, hỏng nếu có dấu hiệu máy chủ (`__MAY_CHU__`), chữ đề mẫu, `service_role`; hỏng nếu build có `VITE_CHO_DEMO=1` khi đặt `BAN_THAT=1` (chặn bật nhầm tài khoản demo ở bản dùng thật)

**CSDL (data-model.md)**
- [x] T020 `supabase/migrations/0001_bang.sql`: 9 bảng + `private.bi_mat`; ràng buộc `students.ma_ca_nhan` (4 số), unique `students(class_id, ma_hs)`, `sessions.ma_phong` (6 số, unique khi `trang_thai='mo'`), `attempts` unique(`session_id`,`student_id`) + `fillfactor=70` + index hàng đợi, `attempt_events` chia theo tháng, unique `accepted_answers(session_id, cau_id, dap_an)`, trigger chặn sửa `exam_snapshots`
- [x] T021 `supabase/migrations/0002_rls.sql`: bật RLS mọi bảng; thu hồi mọi quyền + quyền mặc định của `anon`; chính sách `teacher_id = gv` theo bảng quyền trong data-model.md; hàm `public.gv()`
- [x] T022 `tests/sql/nen-supabase.ts`: PGlite + pgcrypto, vai `anon`/`authenticated`/`service_role`(BYPASSRLS), `auth.jwt()`/`auth.uid()`, quyền mặc định giống Supabase, nạp mọi migration theo thứ tự; hàm `voiVai(vai, sub?)`
- [x] T023 `tests/sql/rls.test.ts`: mọi bảng bật RLS; `anon` không có quyền bảng nào và `select` mọi bảng ra 0 dòng/lỗi; giáo viên A không đọc/sửa/xoá lớp, học sinh, đề, ca, bài của B

## Phase 3: User Story 1 — Học sinh làm và nộp (P1) 🎯 MVP

**Goal**: vào phòng → làm → lưu → nộp → biên nhận, không mất câu.
**Independent Test**: ca tạo sẵn bằng SQL/fixture; học sinh giả đi trọn; đối chiếu bài trên máy chủ.

- [x] T030 [US1] `supabase/migrations/0003_rpc_hoc_sinh.sql`: cấp/kiểm vé HMAC (research R3), `ds_ten_phong`, `vao_phong_noi_bo` (INSERT … ON CONFLICT, đếm `attempts.sai_ma`, khoá ở 5, `MAY_KHAC`), `luu_bai`, `nop_bai` theo `contracts/rpc.md`; kiểm gói R5; `attempts.rev`; thu hồi/cấp `execute`
- [x] T031 [P] [US1] `tests/sql/ve.test.ts`: vé đúng ghi được; vé X ghi bài Y bị từ chối; sửa chữ ký, vé hết hạn, ca đã kết thúc, quá hạn + 5 phút → từ chối; `anon` không gọi được hàm nội bộ
- [x] T032 [P] [US1] `tests/sql/luu-nop.test.ts`: `rev` cũ/trùng không đè; gói sai khuôn/quá lớn/câu lạ → `GOI_SAI`; nộp hai lần cùng biên nhận; sai mã 5 lần → `BI_KHOA`; máy khác → `MAY_KHAC`; rời màn hình ≥ `khoa_sau` → khoá
- [x] T033 [P] [US1] `tests/sql/ro-ri.test.ts`: quét JSON mọi phản hồi phía HS (`ds_ten_phong`, `vao_phong_noi_bo`, `luu_bai`, `nop_bai`) không chứa đáp án, `students.ma_hs`, `students.ma_ca_nhan`, bài của bạn khác
- [x] T034 [US1] `supabase/functions/vao-phong/index.ts` theo `contracts/vao-phong.md` (bộ nhớ đệm 30 s, mã lỗi → câu tiếng Việt)
- [x] T035 [P] [US1] `src/modules/lam-bai/xuLy.ts` + test: thay đổi chờ gửi theo `rev`, xác nhận gói, khoảng chờ tăng dần + ngẫu nhiên, tự nộp trễ 0–30 s, đếm thay đổi chờ gửi
- [x] T036 [P] [US1] `src/modules/lam-bai/duLieu.ts`: IndexedDB (bài, thay đổi chờ gửi, lượt nghe), gọi `vao-phong`/`luu_bai`/`nop_bai`; `index.ts`
- [x] T037 [P] [US1] `src/modules/bao-mat/`: mã máy (localStorage), ghi rời màn hình (blur/visibility/thoát toàn màn hình), chặn bôi đen/sao chép/dán/chuột phải/in/F12/Ctrl+U
- [x] T038 [US1] `src/app/hoc-sinh/vao-thi/`: mã phòng → tìm tên → bàn phím mã cá nhân (bám bản mẫu)
- [x] T039 [US1] `src/app/hoc-sinh/lam-bai/`: tải đề từ `de_url`, xáo theo `hat_giong`, hiển thị qua `registry.client` + `stimuli`, đồng hồ giờ máy chủ, trạng thái mạng (FR-025), đánh dấu xem lại, hộp xác nhận nộp liệt kê câu chưa làm/làm dở
- [x] T040 [US1] `src/app/hoc-sinh/bien-nhan/`: biên nhận; màn "đã nộp trên máy, đang chờ mạng"

## Phase 4: User Story 2 — Giáo viên chuẩn bị và mở ca (P2)

**Independent Test**: tài khoản demo → đề mẫu → lớp 5 em → mở ca → mã phòng; sửa đề gốc không đổi ca.

- [x] T050 [P] [US2] `src/modules/dang-nhap/`: `vaoDemo()` (đăng nhập ẩn danh sau cờ `VITE_CHO_DEMO`), `dangXuat()`, `nguoiDung()`, `theoDoiDangNhap()`; upsert `teachers`
- [x] T051 [P] [US2] `src/dung-chung/de-mau.ts`: đề mẫu dữ liệu giả (đủ 3 dạng + đoạn đọc), dùng chung cho giao diện giáo viên, test và quét gói; `src/modules/de-thi/` (chỉ máy chủ, cửa `index.ts`): `dongBangDe()` (kiểm `sourceSchema`, `split`, `ma_bam`, `diem_toi_da`) + test (bản HS không chứa đáp án, sửa đề gốc không đổi bản đã đóng băng)
- [x] T052 [P] [US2] `src/modules/lop-hoc/`: đọc danh sách dán (Mã HS ⇥ Họ tên), báo dòng lỗi, sinh `students.ma_ca_nhan` 4 số không trùng trong lớp + test
- [x] T053 [US2] `src/may-chu.ts` + `scripts/dong-goi-may-chu.mjs` → `supabase/functions/_shared/may-chu.js`; test đóng gói chạy được
- [x] T054 [US2] `supabase/functions/mo-ca/index.ts` theo `contracts/ham-giao-vien.md` (mã phòng `sessions.ma_phong` 6 số, tải bản HS lên bucket `de-thi`)
- [x] T055 [US2] `src/app/giao-vien/` khung: thanh bên + điều hướng hash (bám bản mẫu), màn đăng nhập demo
- [x] T056 [P] [US2] `src/app/giao-vien/de/`: danh sách đề, nút Tạo đề mẫu, xem trước bằng `registry.client`
- [x] T057 [P] [US2] `src/app/giao-vien/lop/`: tạo lớp, dán danh sách, hộp xác nhận, xem mã cá nhân để in
- [x] T058 [US2] `src/app/giao-vien/ca-thi/`: chọn đề + lớp + thời lượng + khoá sau 3/5/chỉ cảnh báo + số lần nghe + cho xem điểm → `mo-ca` → hiện mã phòng
- [x] T059 [P] [US2] `src/dung-chung/`: `HopXacNhan`, `Toast`, `supabase.ts` (chỉ URL + khoá anon), dịch mã lỗi → tiếng Việt

## Phase 5: User Story 3 — Theo dõi và điểm (P3)

- [x] T060 [US3] `supabase/migrations/0004_rpc_giao_vien.sql`: `tom_tat_ca`, `mo_khoa`, `ket_thuc_ca`, `them_dap_an` theo `contracts/rpc.md`
- [x] T061 [US3] `supabase/migrations/0005_hang_doi_cham.sql`: `lay_me_cham` (SKIP LOCKED), `ghi_diem`, trigger chấm lại khi thêm `accepted_answers`
- [x] T062 [P] [US3] `tests/sql/giao-vien.test.ts`: `tom_tat_ca`/`mo_khoa`/`ket_thuc_ca` của ca B bị A từ chối; kết thúc ca chốt bài đang làm; mở khoá cho đổi máy; hàng đợi không chấm trùng; thêm `accepted_answers` đặt lại bài đã chấm của ca về hàng đợi (FR-032); hằng số SQL (5 lần sai mã, 5 phút ân hạn) khớp `src/dung-chung/hang-so.ts`
- [x] T063 [P] [US3] `src/modules/cham-diem/`: `chamBai()` qua `registry.server`, quy thang 10, chấm theo `v` của đề + test khớp bảng ví dụ (SC-005)
- [x] T064 [US3] `supabase/functions/may-cham/index.ts` theo `contracts/ham-giao-vien.md`
- [x] T065 [P] [US3] `src/modules/theo-doi/`: từ dòng `tom_tat_ca` ra trạng thái hiển thị (chưa vào, đang làm n/N, đã nộp, mất kết nối, khoá, chờ máy gửi bài) + test
- [x] T066 [US3] `src/app/giao-vien/theo-doi/`: sơ đồ phòng hỏi 10 s, mở khoá, kết thúc ca (hộp xác nhận)
- [x] T067 [US3] `src/app/giao-vien/ket-qua/`: gọi `may-cham` rồi bảng điểm thang 10 + điểm thô, "đang chấm"; danh sách câu trả lời ngắn bị chấm sai kèm nút "Chấp nhận cách viết này" (hộp xác nhận → `them_dap_an` → chấm lại)

## Phase 6: User Story 4 — Tự chứng minh an toàn và chịu tải (P4)

- [x] T070 [US4] `supabase/migrations/0006_kiem_bao_mat.sql`: `kiem_bao_mat()` + test PGlite gọi nó ra rỗng
- [x] T071 [US4] `tests/bao-mat/tu-xa.test.ts`: chạy lên project dev khi có `.env.local` (bỏ qua khi thiếu): `kiem_bao_mat()` rỗng; khoá anon đọc mọi bảng ra 0 dòng; 2 giáo viên demo A/B chéo quyền; vé X/Y; vé hết hạn; phản hồi `vao-phong` không lọt mã HS/mã cá nhân/đáp án; dọn dữ liệu thử sau khi chạy
- [x] T072 [P] [US4] `tests/load/kich-ban-a.js` (k6): 500 VU vào trong 2 phút, tải đề, lưu 20 s/lần 45 phút, nộp rải 1 phút; ngưỡng p95 và lỗi theo SC-006; đếm câu đã gửi để đối chiếu; `tests/load/README.md` cách chạy + chuẩn bị ca thử

## Phase 7: Polish

- [x] T080 `docs/ARCHITECTURE.md` → bản 0.5 (Vite tĩnh, Cloudflare Pages + R2, `src/app` thay `apps/web/app`, hàm `mo-ca`, vé HMAC trong SQL, PGlite, tài khoản demo tạm); giữ bản 0.4 thành `docs/ARCHITECTURE-ban-0.4.md`
- [x] T081 `README.md` ngắn (lệnh, cấu trúc, trỏ `quickstart.md`)
- [ ] T082 Chạy `npm test`, `npm run lint`, `npm run build`; thử giao diện 1400px + 390px trên trình duyệt tích hợp, sáng/tối; Chrome 109 kiểm tay ở phòng máy thật (bước 3 mục 13 ARCHITECTURE), vòng này chỉ có build target `chrome109`
- [x] T083 Codex soát chéo (skill `giao-codex`, chỉ đọc) phần SQL/RLS/vé; sửa theo góp ý đúng (13 điểm: sửa 10, ghi giới hạn 3 trong ARCHITECTURE §14; test `tests/sql/chong-lach.test.ts`)
- [ ] T084 Khi thầy đã tạo project dev: `db push`, deploy 3 hàm (hỏi trước), đi trọn vòng theo `quickstart.md` C, chạy `kiem:bao-mat`
- [ ] T085 Commit theo phần (không push); nhật ký `D:\CLAUDE\nhat-ky-phien\` theo `MAU.md`

## Dependencies & Execution Order

- Setup → Foundational (T010–T023) → US1 → US2 → US3 → US4 → Polish.
- US1 test được độc lập bằng ca tạo sẵn trong PGlite (T031–T033) trước khi có giao diện giáo viên.
- T053 (gói mã máy chủ) cần T014; T054/T064 cần T053; T067 cần T064.
- T084 cần thầy tạo project + `supabase login` (thầy tự làm).

## Parallel Example

```text
Sau T010: T011, T012, T013 song song (3 thư mục dạng câu khác nhau).
Sau T030: T031, T032, T033 song song (3 tệp test khác nhau); T035, T036, T037 song song.
```

## Implementation Strategy

- MVP = Phase 1–3 + phần SQL của Phase 5 đủ để chấm: chứng minh được "đáp án không lộ, vé đúng người,
  không mất câu" trên PGlite trước khi có project Supabase.
- Mỗi phase xong: `npm test` + `npm run lint` qua rồi commit.
