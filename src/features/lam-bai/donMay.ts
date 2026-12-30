// Dọn dữ liệu làm bài trên máy phòng máy: lớp sau ngồi cùng máy không được thấy đề và câu đã chọn của lớp trước.
// Bài còn câu chưa gửi được là bản cứu bài: không bao giờ xoá.

/** Bài máy chủ đã nhận đủ mà không nộp trên máy này: giữ thêm chừng này (còn giữ số lượt nghe nếu em vào lại). */
export const GIU_BAI_MS = 3 * 24 * 3600_000;

export const khoaSauKhiNop = (p: { baiId: string; maBam: string }) => ['bai:' + p.baiId, 'de:' + p.maBam];

/** Biên nhận ghi ít câu hơn bài trên máy thì máy chủ chưa giữ đủ: không xoá. */
export const duCau = (s: { bai: object } | undefined, soCauDaLam: number) => !s || Object.keys(s.bai).length <= soCauDaLam;

/** Các khoá cần xoá lúc mở trang. Đề: máy chủ gửi lại khi vào phòng, chỉ giữ đề của phiên đang thi. */
export function khoaCanXoa(muc: { khoa: string; gia: unknown }[], phien: { baiId: string; maBam: string } | undefined, bayGio: number): string[] {
  return muc.flatMap(({ khoa, gia }) => {
    if (khoa.startsWith('de:')) return khoa === 'de:' + phien?.maBam ? [] : [khoa];
    if (!khoa.startsWith('bai:') || khoa === 'bai:' + phien?.baiId) return [];
    const s = gia as { doiCho?: unknown; suaLuc?: number };
    if (!s || typeof s !== 'object' || !s.doiCho || Object.keys(s.doiCho).length) return [];
    return s.suaLuc === undefined || bayGio - s.suaLuc > GIU_BAI_MS ? [khoa] : [];
  });
}
