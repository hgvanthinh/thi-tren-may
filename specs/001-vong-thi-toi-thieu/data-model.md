# Data Model: Vòng thi tối thiểu

> **Ghi chú 04/12/2026:** tài liệu này viết cho Supabase. Thầy Thịnh đã quyết định chuyển sang Firebase; phần máy chủ, CSDL, đăng nhập, cách chạy đã bị thay bởi constitution 2.0.0 và `docs/ARCHITECTURE.md` bản 0.6 (cách thiết lập: `docs/THIET-LAP-FIREBASE.md`). Phần yêu cầu nghiệp vụ vẫn giữ.

Theo ARCHITECTURE mục 6. Mọi bảng ở schema `public`, bật RLS, `anon` không quyền.
`gv` = `auth.jwt()->>'sub'` (chữ). Mọi bảng có `teacher_id text` để RLS một điều kiện `teacher_id = gv`.

| Bảng | Cột chính | Ràng buộc / chỉ mục | Quyền giáo viên (RLS) |
|---|---|---|---|
| `teachers` | `id text pk` (= gv), `ten`, `truong`, `tao_luc` | | select/insert/update dòng của mình |
| `classes` | `id uuid`, `teacher_id`, `ten`, `nam_hoc` | | select/insert/update/delete của mình |
| `students` | `id uuid`, `class_id`, `teacher_id`, `ma_hs text`, `ho_ten`, `ma_ca_nhan char(4)` | unique(`class_id`,`ma_hs`); `ma_ca_nhan ~ '^[0-9]{4}$'`; đúng 4 trường dữ liệu HS | như trên |
| `exams` | `id uuid`, `teacher_id`, `ten`, `nguon` ('mau'\|'gvdm'), `gvdm_id`, `phien_ban`, `noi_dung jsonb`, `tao_luc` | | như trên |
| `exam_snapshots` | `id uuid`, `exam_id`, `teacher_id`, `ban_hs jsonb`, `ban_dap_an jsonb`, `ds_cau jsonb` (mã câu → dạng), `ma_bam text`, `diem_toi_da numeric`, `tao_luc` | trigger chặn UPDATE/DELETE | chỉ select (ghi qua `mo-ca`) |
| `sessions` | `id uuid`, `teacher_id`, `snapshot_id`, `class_id`, `ten`, `ma_phong text`, `bat_dau`, `thoi_luong_phut`, `han_nop` (= bat_dau + thoi_luong), `cai_dat jsonb` (`khoa_sau` 3\|5\|0, `cho_xem_diem` bool, `so_lan_nghe`), `trang_thai` ('mo'\|'ket_thuc'), `de_url` | unique(`ma_phong`) where `trang_thai='mo'`; `ma_phong ~ '^[0-9]{6}$'` | select; update chỉ qua RPC |
| `attempts` | `id uuid`, `session_id`, `student_id`, `teacher_id`, `may text`, `the_ve int 0` (đời vé), `hat_giong int`, `bai_lam jsonb '{}'`, `rev int 0`, `trang_thai`, `sai_ma int 0`, `roi_man_hinh int 0`, `su_viec_rev int 0`, `lan_cuoi timestamptz`, `vao_luc`, `nop_luc`, `bien_nhan`, `diem numeric`, `diem_toi_da numeric`, `chi_tiet jsonb`, `cham_luc` | unique(`session_id`,`student_id`); index(`session_id`); index(`trang_thai`,`cham_luc`) cho hàng đợi; `fillfactor=70`; không index `bai_lam` | chỉ select |
| `attempt_events` | `id bigint`, `attempt_id`, `session_id`, `teacher_id`, `loai`, `du_lieu jsonb`, `luc` | chia bảng theo tháng (`partition by range(luc)`, có bảng mặc định); chỉ thêm | chỉ select |
| `accepted_answers` | `id uuid`, `session_id`, `teacher_id`, `cau_id`, `dap_an text`, `tao_luc` | unique(`session_id`,`cau_id`,`dap_an`); trigger chấm lại ca | select/insert/delete của mình |
| `private.bi_mat` | `ten text pk`, `gia_tri text` | schema `private` không mở qua API | không |

## Trạng thái bài làm (`attempts.trang_thai`)

```
chua_vao ──(đúng mã)──> dang_lam ──(nộp / hết giờ / kết thúc ca)──> da_nop ──(chấm)──> (cham_luc có giá trị)
   │                       │
   └─(sai mã 5 lần)─> khoa <┘ (rời màn hình ≥ khoa_sau, hoặc máy khác xin vào)
                       │
                       └─(giáo viên mở khoá)──> dang_lam (cho phép đổi máy: may := null)
```

- `chua_vao` chỉ xuất hiện khi học sinh đã nhập sai mã (để đếm `sai_ma`); học sinh chưa động gì thì chưa có dòng.
- Máy khác xin vào khi đang `dang_lam`: từ chối `MAY_KHAC`, ghi sự việc; không tự khoá bài.
- Mở khoá: `trang_thai := 'dang_lam'`, `sai_ma := 0`, `roi_man_hinh := 0`, khi đổi máy `may := null`, `the_ve := the_ve + 1` (máy kế tiếp vào được, vé cũ hết dùng), ghi sự việc `mo_khoa`.

## Khuôn đề (`exams.noi_dung`)

```json
{ "nhom": [ { "ngu_lieu": { "loai": "passage", "v": 1, "text": "..." } | null,
              "cau": [ { "id": "q1", "type": "trac-nghiem", "v": 1, "diem": 1, ...khuôn nguồn của dạng } ] } ] }
```

Bản học sinh giữ nguyên cấu trúc, mỗi câu thay khuôn nguồn bằng `pub` của dạng; bản đáp án:
`{ "q1": { "type": "trac-nghiem", "v": 1, "diem": 1, "key": {...} } }`.

## Bài làm (`attempts.bai_lam`)

`{ "q1": { "type": "trac-nghiem", "v": 1, "a": { "chon": 2 } } }` — `a` theo `answerSchema` của dạng, chỉ số gốc.

## Sự việc (`attempt_events.loai`)

`roi_man_hinh`, `mat_mang`, `co_mang`, `sai_ma`, `may_khac`, `khoa`, `mo_khoa`, `ket_thuc_ca`.
