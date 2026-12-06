// Mọi hằng số vận hành ở một chỗ (constitution VII). Cloud Functions (functions/src) nhập thẳng tệp này,
// nên máy chủ và trình duyệt luôn dùng cùng một giá trị, không còn bản sao.
export const LUU_MOI_GIAY = 20;
export const CHO_TOI_THIEU_GIAY = 10;
export const CHO_TOI_DA_GIAY = 60;
export const NGAU_NHIEN_GUI_LAI_GIAY = 5;
export const TRE_TU_NOP_TOI_DA_GIAY = 30;
export const SO_LAN_SAI_MA = 5;
export const AN_HAN_NOP_PHUT = 5;
export const THEO_DOI_MOI_GIAY = 10;
export const MAT_KET_NOI_SAU_GIAY = 60;
export const DO_DAI_TRA_LOI_NGAN = 100;

/** Vùng đặt Cloud Functions và Firestore (Singapore, gần Việt Nam nhất). Firestore chọn rồi không đổi được. */
export const VUNG_MAY_CHU = 'asia-southeast1';
/** Số chữ số của PIN ca (chung cả lớp, sinh khi mở ca). Dài hơn 4 để khó dò khi cả lớp cùng biết một mã. */
export const PIN_CA_DO_DAI = 6;
/** Vé học sinh còn hạn đến hạn nộp + ân hạn + bấy nhiêu giờ. */
export const VE_THEM_GIO = 1;
/** Giới hạn gói lưu bài (kiểm ở hàm luuBai/nopBai). */
export const GOI_TOI_DA_BYTE = 65536;
export const GOI_TOI_DA_CAU = 200;
export const CAU_TOI_DA_BYTE = 2048;
export const SU_VIEC_TOI_DA = 20;
