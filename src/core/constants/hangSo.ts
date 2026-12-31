// Mọi hằng số vận hành ở một chỗ (constitution VII). Cloud Functions (functions/src) nhập thẳng tệp này,
// nên máy chủ và trình duyệt luôn dùng cùng một giá trị, không còn bản sao.
/** Nhịp lưu bài khi mạng tốt (máy chủ trả về cho máy học sinh). Tăng thì bớt lượt gọi hàm; phải còn đủ chỗ cho một lần gửi lại trước MAT_KET_NOI_SAU_GIAY. */
export const LUU_MOI_GIAY = 30;
/** Lần gửi lại đầu tiên sau khi lỗi; các lần sau tăng gấp đôi. */
export const GUI_LAI_SAU_GIAY = 20;
export const CHO_TOI_THIEU_GIAY = 10;
export const CHO_TOI_DA_GIAY = 60;
export const NGAU_NHIEN_GUI_LAI_GIAY = 5;
export const TRE_TU_NOP_TOI_DA_GIAY = 30;
/** Còn để đọc bài làm cũ (thời còn PIN ca): bài sai mã bấy nhiêu lần đã bị khoá. Vào phòng nay không còn mã nào để sai. */
export const SO_LAN_SAI_MA = 5;
export const AN_HAN_NOP_PHUT = 5;
/** Học sinh vào muộn trong bấy nhiêu phút đầu (giáo viên chọn khi mở ca) vẫn được đủ thời gian làm bài. */
export const VAO_MUON_TOI_DA_PHUT = 30;
export const THEO_DOI_MOI_GIAY = 10;
export const MAT_KET_NOI_SAU_GIAY = 60;
/** Trang Theo dõi: ca không đặt "khoá sau" thì rời màn hình từ bấy nhiêu lần là báo đỏ. */
export const ROI_BAO_DO_MAC_DINH = 3;
export const DO_DAI_TRA_LOI_NGAN = 100;

/** Vùng đặt Cloud Functions và Firestore (Singapore, gần Việt Nam nhất). Firestore chọn rồi không đổi được. */
export const VUNG_MAY_CHU = 'asia-southeast1';
/** Vé học sinh còn hạn đến hạn nộp + ân hạn + bấy nhiêu giờ. */
export const VE_THEM_GIO = 1;
/** Giới hạn gói lưu bài (kiểm ở hàm luuBai/nopBai). */
export const GOI_TOI_DA_BYTE = 65536;
export const GOI_TOI_DA_CAU = 200;
export const CAU_TOI_DA_BYTE = 2048;
export const SU_VIEC_TOI_DA = 20;
/** Một hình trong đề tối đa 2 MB (storage.rules chặn đúng mức này). */
export const ANH_TOI_DA_BYTE = 2 * 1024 * 1024;
