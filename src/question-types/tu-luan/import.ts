// Câu tự luận / thực hành: chỉ nhận từ file Word (câu ở phần "Tự luận" / "Thực hành"); GVĐM không gửi nội dung tự luận.
import type { DangCauNhap } from '../_contract/types';
import { GHI_CHU, type NoiLam } from './shared';

export const nhap: DangCauNhap = {
  id: 'tu-luan',
  version: 1,
  ten: 'Tự luận / Thực hành',
  diem: 1,
  tuGvdm: () => null,
  tuWord(k) {
    if (!k.ngoaiMay) return null;
    const de = [k.de, ...k.pa.map((p) => `${p.nhan}. ${p.chu}`)].filter(Boolean).join('\n');
    return de ? { src: { de, noi_lam: k.ngoaiMay } } : { lyDo: 'câu tự luận không có nội dung' };
  },
  vanBan(src) {
    const n = (src as { noi_lam?: NoiLam }).noi_lam;
    return { dong: [], dapAn: n ? 'Giáo viên chấm tay' : '', ghiChu: n ? GHI_CHU[n]?.ngan : undefined };
  },
};
