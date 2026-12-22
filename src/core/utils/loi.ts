// Mã lỗi ngắn từ máy chủ → câu tiếng Việt (một chỗ duy nhất). Không hiện lỗi gốc cho người dùng.
const CAU: Record<string, string> = {
  MAT_MANG: 'Mất mạng. Bài vẫn lưu trên máy, sẽ tự gửi khi có mạng.',
  LOI_MAY_CHU: 'Máy chủ đang bận. Thử lại sau ít giây.',
  DU_LIEU_SAI: 'Dữ liệu chưa đúng. Kiểm tra lại rồi thử lại.',
  CHUA_DANG_NHAP: 'Phiên đăng nhập đã hết. Đăng nhập lại.',
  KHONG_CO: 'Không tìm thấy (hoặc không phải của bạn).',
  PHONG_KHONG_CO: 'Không tìm thấy phòng thi này. Em xem lại 6 số mã phòng thầy cô cho. Nếu đúng mà vẫn không vào được thì ca thi chưa mở hoặc đã kết thúc, hỏi thầy cô.',
  SBD_KHONG_CO: 'Không có số báo danh này trong lớp. Kiểm tra lại số trên giấy báo hoặc hỏi thầy cô.',
  BI_KHOA: 'Số báo danh này đang bị khoá. Gọi thầy cô mở khoá.',
  MAY_KHAC: 'Số báo danh này đang thi ở máy khác. Gọi thầy cô nếu em đổi máy.',
  DA_NOP: 'Em đã nộp bài rồi.',
  HET_GIO: 'Ca thi đã hết giờ.',
  QUA_HAN: 'Đã quá hạn nộp bài.',
  CA_DONG: 'Ca thi đã kết thúc.',
  VE_SAI: 'Phiên làm bài không hợp lệ. Vào lại phòng thi.',
  VE_HET_HAN: 'Phiên làm bài đã hết hạn. Vào lại phòng thi.',
  GOI_SAI: 'Bài gửi lên chưa đúng khuôn. Tải lại trang rồi làm tiếp.',
  XEM_DIEM_KHONG_DUNG: 'Chỉ đề toàn trắc nghiệm và đúng/sai mới cho học sinh xem điểm ngay sau khi nộp.',
  DE_LOI: 'Đề có câu chưa đúng khuôn.',
  DIEU_KHOAN_CU: 'Điều khoản vừa được cập nhật. Tải lại trang để đọc bản mới rồi đồng ý.',
  CA_DANG_MO: 'Lớp đang có ca thi mở. Kết thúc ca ở trang Theo dõi rồi xoá lớp.',
  TEN_MIEN_CHUA_PHEP: 'Tên miền này chưa được phép đăng nhập (thêm vào Authentication → Settings → Authorized domains của project Thi trên máy).',
  DANG_NHAP_HUY: 'Chưa đăng nhập xong (cửa sổ Google đã đóng hoặc bị chặn). Thử lại.',
};

export class LoiApp extends Error {
  constructor(public ma: string, public them: Record<string, unknown> = {}) {
    super(ma);
  }
}

/** Lấy mã ngắn từ câu lỗi của máy chủ. Firebase SDK (từ @firebase/functions 0.14) gắn thêm " [mã HTTP]", ví dụ "CA_DANG_MO [400]". */
export function maTuCauLoi(cau: string | undefined): string | null {
  return /^([A-Z_]+)(?: \[\d+\])?$/.exec(cau ?? '')?.[1] ?? null;
}

/** `rieng`: câu thay cho từng mã theo màn (ví dụ mất mạng khi chưa vào thi thì chưa có bài nào để lưu). */
export function cauLoi(e: unknown, rieng: Record<string, string> = {}): string {
  const ma = e instanceof LoiApp ? e.ma : 'LOI_MAY_CHU';
  return rieng[ma] ?? CAU[ma] ?? CAU.LOI_MAY_CHU;
}
