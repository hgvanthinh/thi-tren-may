// Tính chất của đề suy ra từ nội dung, dùng chung cho trang giáo viên (ẩn/xám tuỳ chọn) và hàm máy chủ (kiểm lại).
/** Dạng câu máy chấm xong là điểm chốt, không đổi sau khi giáo viên thêm cách viết chấp nhận. */
export const DANG_DIEM_CHOT = ['trac-nghiem', 'dung-sai'];
/** Dạng câu làm ngoài phần mềm thi (cờ `ngoaiMay` trong sổ dạng câu): máy không chấm, không ảnh hưởng tuỳ chọn xem điểm. */
export const DANG_NGOAI_MAY = ['tu-luan'];

/** Đề có phần nghe: tuỳ chọn "số lần được nghe" chỉ có nghĩa khi có. */
export function deCoNghe(nhom: { ngu_lieu: { loai: string } | null }[]): boolean {
  return nhom.some((n) => n.ngu_lieu?.loai === 'audio');
}

/** Cho học sinh xem điểm ngay sau nộp chỉ đúng khi mọi câu thuộc dạng điểm chốt (trắc nghiệm, đúng/sai). */
export function choPhepHienDiem(dsDangCau: string[]): boolean {
  const may = dsDangCau.filter((d) => !DANG_NGOAI_MAY.includes(d));
  return may.length > 0 && may.every((d) => DANG_DIEM_CHOT.includes(d));
}
