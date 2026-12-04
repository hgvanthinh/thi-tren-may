# Thử tải (ARCHITECTURE mục 9)

Kịch bản A (500 học sinh) đã viết, **chưa chạy**. Chỉ chạy trên project Supabase THỬ, không bao giờ trên project có dữ liệu thật.

## Chuẩn bị
1. Mở một ca bằng app (để có đề đã đóng băng trên kho tệp).
2. SQL Editor của project thử: chạy `tao-ca-thu.sql` (lớp 500 học sinh tên giả, mã cá nhân 2468, phòng 900001).
3. Cài k6 trên máy chạy thử (khuyên máy cloud thuê theo giờ gần Singapore; k6 khoảng 30 MB, hỏi trước nếu đang dùng 4G).

## Chạy
```powershell
k6 run -e SUPABASE_URL=https://<project>.supabase.co -e SUPABASE_ANON_KEY=<khoá anon> -e MA_PHONG=900001 tests/load/kich-ban-a.js
```
Chạy thử nhanh (20 học sinh, 2 phút): thêm `-e SO_HS=20 -e PHUT_LAM=2 -e GIAY_VAO=10 -e GIAY_NOP=10`.

## Đạt khi
- p95: vào phòng < 1 s, lưu < 0,5 s, nộp < 1 s; lỗi sau thử lại < 0,1 % (ngưỡng đã đặt trong `options.thresholds`).
- 0 câu mất: `cau_da_gui` của k6 bằng tổng số câu trong CSDL (câu lệnh cuối `tao-ca-thu.sql`).
- CPU CSDL (bảng điều khiển Supabase) dưới 70 %.

Kịch bản B–E (5.000 học sinh, tăng đến gãy, tắt CSDL, mất mạng) làm ở vòng sau.
