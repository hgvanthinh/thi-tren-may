# Contract: hàm edge `vao-phong` (học sinh, không cần đăng nhập)

`POST /functions/v1/vao-phong` · header `apikey: <anon>` · `--no-verify-jwt` · CORS mở cho tên miền app.
Hàm dùng khoá `service_role` gọi 2 RPC nội bộ; không tự truy vấn bảng.

## Bước 1: danh sách tên
Vào: `{ "buoc": "ds", "ma_phong": "123456" }`
Ra 200: `{ "ten_ca": "...", "thoi_luong_phut": 45, "hoc_sinh": [ { "id": "<uuid>", "ho_ten": "...", "dang_thi": false } ] }`
- Bộ nhớ đệm 30 s theo `ma_phong` trong hàm (cờ `dang_thi` có thể trễ ≤ 30 s; bước 2 vẫn kiểm thật).
- Không có `ma_hs`, `ma_ca_nhan`, điểm.

## Bước 2: vào thi
Vào: `{ "buoc": "vao", "ma_phong": "123456", "hoc_sinh": "<uuid>", "ma_ca_nhan": "1234", "may": "<uuid máy>" }`
Ra 200: `{ "ve": "<bai>.<het_han>.<ma_may>.<hmac>", "han_nop": "ISO", "gio_may_chu": "ISO", "hat_giong": 123, "de_url": "https://.../de-thi/<ma_bam>.json", "bai_lam": {...}, "rev": 7, "cai_dat": { "khoa_sau": 3, "so_lan_nghe": 2 }, "ho_ten": "..." }`
- `bai_lam`/`rev` trả lại bài đã có trên máy chủ (vào lại, đổi máy sau mở khoá).

## Lỗi (mọi bước): 4xx/5xx `{ "loi": "<MA>" }` (kèm `con_lai` với SAI_MA, `bien_nhan` với DA_NOP); câu tiếng Việt dịch ở front-end (`src/dung-chung/loi.ts`), một chỗ duy nhất

| Mã | Khi |
|---|---|
| `PHONG_KHONG_CO` | sai mã phòng / ca không mở |
| `SAI_MA` | sai mã cá nhân (kèm `con_lai` số lần) |
| `BI_KHOA` | đã sai 5 lần hoặc bị khoá vì rời màn hình |
| `MAY_KHAC` | tên đang thi ở máy khác (báo trước khi thử mã: máy lạ không khoá được bài, không dò được mã) |
| `DA_NOP` | đã nộp (kèm `bien_nhan`, chỉ sau khi đúng mã cá nhân) |
| `HET_GIO` | quá hạn nộp + 5 phút (cả bước danh sách tên) |
| `DU_LIEU_SAI` | thiếu/sai khuôn trường vào |
| `LOI_MAY_CHU` | lỗi khác (không kèm chi tiết) |
