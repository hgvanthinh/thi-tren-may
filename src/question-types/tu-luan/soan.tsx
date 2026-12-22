// Soạn câu tự luận / thực hành: chỉ sửa đề bài, kèm ghi chú cố định (khuôn ở server.ts: de, noi_lam).
// Không cho chọn nơi làm khi soạn cho đỡ rối: câu mới mặc định 'giay'; câu nhập từ Word giữ noi_lam đã đọc được.
import type { DangCauSoan } from '../_contract/types';
import { TruongChu } from '../_contract/TruongChu';
import { NOI_LAM, type NoiLam } from './shared';

export interface Src {
  de: string;
  noi_lam: NoiLam;
}

export const soan: DangCauSoan<Src> = {
  id: 'tu-luan',
  version: 1,
  ten: 'Tự luận / Thực hành',
  moi: () => ({ de: '', noi_lam: 'giay' }),
  kiem(c) {
    if (!c.de.trim()) return 'chưa có nội dung câu hỏi';
    if (!NOI_LAM.includes(c.noi_lam)) return 'chưa chọn nơi làm';
    return null;
  },
  Soan({ cau, onChange, dau }) {
    return (
      <div>
        <TruongChu anh dau={dau} value={cau.de} onChange={(de) => onChange({ ...cau, de })} placeholder="Đề bài tự luận / thực hành" nhan="Đề bài" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', margin: '4px 0 0 4px', padding: '6px 10px', borderRadius: 8, background: '#fff4e5', border: '1px solid #ffb74d', fontFamily: 'system-ui, sans-serif', fontSize: '0.9rem' }}>
          <b style={{ color: '#b45309' }}>✎ Học sinh làm câu này ngoài phần mềm thi.</b>
          <span style={{ color: '#7c5a1e' }}>Máy không chấm câu này; giáo viên chấm tay rồi cộng điểm.</span>
        </div>
      </div>
    );
  },
};
