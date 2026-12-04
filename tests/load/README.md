# Thử tải (ARCHITECTURE mục 9)

Kịch bản A (500 học sinh) đã viết, **chưa chạy**. Chỉ chạy trên project Firebase THỬ (không bao giờ trên project có dữ liệu thật, không bao giờ trên project GVĐM).

## Chuẩn bị
1. Giáo viên thử đăng nhập app một lần (để có tài khoản), lấy uid trong Firebase Console > Authentication.
2. Tạo lớp 499 học sinh tên giả, mã cá nhân chung 2468 (một lần ghi Firestore tối đa 500 thao tác):
   ```powershell
   gcloud auth application-default login
   npm run cai:ham
   node tests/load/tao-lop-thu.mjs <project-id-thu> <uid-giao-vien>
   ```
3. Vào app bằng giáo viên đó, mở ca 60 phút với lớp "Thử tải", tạo đề mẫu nếu chưa có. Ghi lại mã phòng.
4. Cài k6 trên máy chạy thử (khuyên máy cloud thuê theo giờ gần Singapore; k6 khoảng 30 MB, hỏi trước nếu đang dùng 4G).

## Chạy
```powershell
k6 run -e PROJECT_ID=<project-id-thu> -e MA_PHONG=<mã phòng> tests/load/kich-ban-a.js
```
Chạy thử nhanh (20 học sinh, 2 phút): thêm `-e SO_HS=20 -e PHUT_LAM=2 -e GIAY_VAO=10 -e GIAY_NOP=10`.
Chạy với bộ giả lập trên máy: thêm `-e BASE_URL=http://127.0.0.1:5001/demo-thi-tren-may/asia-southeast1`.

## Đạt khi
- p95: vào phòng < 1 s, lưu < 0,5 s, nộp < 1 s; lỗi sau thử lại < 0,1 % (ngưỡng đã đặt trong `options.thresholds`).
- 0 câu mất: `cau_da_gui` của k6 bằng tổng số câu trong các bài làm của ca (đếm ở trang Kết quả hoặc Firestore).
- Cloud Functions không báo lỗi trong Logs Explorer; số phiên bản (instance) không chạm `maxInstances`.

Kịch bản B–E (5.000 học sinh, tăng đến gãy, tắt máy chủ, mất mạng) làm ở vòng sau.
