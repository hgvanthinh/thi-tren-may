# Contract: RPC Postgres

Lỗi: `raise exception '<MA>'` (chỉ mã, không chi tiết); front-end dịch mã → câu tiếng Việt ở một chỗ.
Mọi hàm `set search_path = ''`, tham số hoá, không ghép chuỗi SQL. Thu hồi `execute` từ `public` rồi cấp đúng vai.

## Học sinh (vai `anon`, `security definer`, kiểm vé dòng đầu)

### `luu_bai(p_ve text, p_rev int, p_doi jsonb, p_su_viec jsonb default '[]')`
1. Kiểm vé `<attempt>.<hết hạn>.<mã máy>.<đời vé>.<HMAC>` (chữ ký, hạn), rồi khoá dòng bài và kiểm máy + đời vé trên dòng đã khoá. Sai: `VE_SAI` / `VE_HET_HAN` / `MAY_KHAC`.
2. Ca `mo`, `now() ≤ han_nop + 5 phút`: sai → `CA_DONG` / `QUA_HAN`.
3. Kiểm gói (research R5): sai → `GOI_SAI`.
4. `UPDATE attempts SET bai_lam = bai_lam || p_doi, rev = p_rev, lan_cuoi = now() WHERE id = … AND rev < p_rev AND trang_thai = 'dang_lam'` (gói cũ/trùng: không ghi, vẫn trả 200).
5. Sự việc (≤ 20/gói, mỗi sự việc `{loai, luc, rev}`) chỉ nhận cái có `rev` > `su_viec_rev` (không đếm trùng khi gói sau gửi lại); `roi_man_hinh` cộng dồn; vượt `khoa_sau` → `trang_thai='khoa'`.
Ra: `{ gio_may_chu, han_nop, cho_giay (10..60), trang_thai, rev_may_chu }`.

### `nop_bai(p_ve text, p_rev int, p_doi jsonb)`
- Như `luu_bai` bước 1–3; nếu đã `da_nop` → trả lại biên nhận cũ (idempotent).
- Ghi gói cuối (nếu `rev` mới hơn), `trang_thai='da_nop'`, `nop_luc`, `bien_nhan` (`BN-<mã phòng>-<6 ký tự>`).
Ra: `{ bien_nhan, so_cau_da_lam, nop_luc, diem?, diem_toi_da? }` (điểm chỉ khi `cho_xem_diem` và đã chấm).

## Giáo viên (vai `authenticated`, kiểm chủ sở hữu)

| Hàm | Việc | Ra |
|---|---|---|
| `tom_tat_ca(p_ca uuid)` | mọi học sinh của lớp + bài (nếu có) | dòng: `hoc_sinh_id, ho_ten, trang_thai, so_cau, roi_man_hinh, mat_ket_noi (lan_cuoi < now()-60s), diem, diem_toi_da, bien_nhan` + `gio_may_chu`, `han_nop`, `trang_thai_ca` |
| `mo_khoa(p_bai uuid, p_doi_may bool)` | khoa → dang_lam; đổi máy: xoá máy, tăng đời vé (mọi vé cũ hết dùng); ghi sự việc | `ok` |
| `ket_thuc_ca(p_ca uuid)` | khoá dòng ca (lượt vào đang chạy phải chờ); ca → ket_thuc; mọi bài đã từng vào (kể cả đang chờ đổi máy) → da_nop bằng lần lưu gần nhất; ghi sự việc | số bài đã chốt |
| `them_dap_an(p_ca uuid, p_cau text, p_dap_an text)` | thêm `accepted_answers` (trigger chấm lại) | `ok` |

Không ai khác gọi được: `anon` bị thu hồi `execute`.

## Nội bộ (chỉ `service_role`)

| Hàm | Gọi từ | Việc |
|---|---|---|
| `ds_ten_phong(p_ma_phong)` | `vao-phong` | danh sách tên + cờ đang thi |
| `vao_phong_noi_bo(p_ma_phong, p_hoc_sinh, p_ma_ca_nhan, p_may)` | `vao-phong` | `INSERT … ON CONFLICT` vào `attempts`, đếm sai mã, cấp vé |
| `lay_me_cham(p_ca uuid, p_so int)` | `may-cham` | lấy mẻ bài cần chấm (`FOR UPDATE SKIP LOCKED`) kèm bản đáp án + cách viết chấp nhận |
| `ghi_diem(p_kq jsonb)` | `may-cham` | ghi điểm mẻ |
| `kiem_bao_mat()` | `tests/bao-mat` | liệt kê bảng thiếu RLS, quyền của `anon` trên bảng, hàm nội bộ lộ cho `anon`/`authenticated` |
