# Contract: hàm edge phía giáo viên (cần JWT giáo viên)

Hàm đọc dữ liệu bằng client mang JWT của giáo viên (RLS kiểm chủ sở hữu), chỉ dùng `service_role`
cho phần ghi mà giáo viên không có quyền ghi trực tiếp (đề đóng băng, ca, điểm).

## `mo-ca`
Vào: `{ "de": "<exam uuid>", "lop": "<class uuid>", "thoi_luong_phut": 45, "khoa_sau": 3, "cho_xem_diem": false, "so_lan_nghe": 2 }`
1. Đọc đề + lớp bằng JWT giáo viên (không thấy → `KHONG_CO`).
2. `dongBangDe(noi_dung)` (mã chung `may-chu.js`): kiểm từng câu theo `sourceSchema`, `split()`, tính `ma_bam` SHA-256 bản HS, `diem_toi_da`. Câu lỗi → `DE_LOI` kèm mã câu.
3. Tải bản HS lên bucket công khai `de-thi/<ma_bam>.json` (tạo bucket nếu chưa có).
4. Ghi `exam_snapshots` + `sessions` (mã phòng 6 số ngẫu nhiên, thử lại khi trùng ca đang mở).
Ra: `{ "ca": "<uuid>", "ma_phong": "123456", "han_nop": "ISO" }`

## `may-cham`
Vào: `{ "ca": "<uuid>" }` (giáo viên, phải là chủ ca) hoặc `{}` với khoá `service_role` (lịch chạy sau này).
Lặp: `lay_me_cham(ca, 200)` → `chamBai()` từng bài (giữ bản đáp án trong bộ nhớ) → `ghi_diem` cho tới khi hết.
Ra: `{ "da_cham": n }`
