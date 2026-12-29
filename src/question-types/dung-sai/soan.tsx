// Soạn câu đúng/sai: 4 ý, mỗi ý chọn Đúng hoặc Sai, và cách chấm (khuôn ở server.ts: de, y 4 ý, dung 4 giá trị, deu).
import type { DangCauSoan } from '../_contract/types';
import { NutNho, TruongChu } from '../_contract/TruongChu';

export interface Src {
  de: string;
  y: string[];
  dung: boolean[];
  deu?: boolean;
}

export const soan: DangCauSoan<Src> = {
  id: 'dung-sai',
  version: 1,
  ten: 'Đúng/Sai (4 ý)',
  moi: () => ({ de: '', y: ['', '', '', ''], dung: [true, true, true, true] }),
  kiem(c) {
    if (!c.de.trim()) return 'chưa có nội dung câu hỏi';
    if (c.y.length !== 4 || c.dung.length !== 4) return 'cần đúng 4 ý';
    if (c.y.some((y) => !y.trim())) return 'có ý để trống';
    return null;
  },
  Soan({ cau, onChange, dau }) {
    return (
      <div>
        <TruongChu anh dau={dau} value={cau.de} onChange={(de) => onChange({ ...cau, de })} placeholder="Đề bài (ví dụ: Read the passage. Is each statement true or false?)" nhan="Đề bài" />
        {cau.y.map((y, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'baseline', paddingLeft: 24 }}>
            <b>{'abcd'[i]})</b>
            <TruongChu anh value={y} onChange={(v) => onChange({ ...cau, y: cau.y.map((t, k) => (k === i ? v : t)) })} placeholder={`Ý ${'abcd'[i]}`} />
            <NutNho chu="Đúng" bat={cau.dung[i]} nhan={`Ý ${'abcd'[i]} là Đúng`} onClick={() => onChange({ ...cau, dung: cau.dung.map((d, k) => (k === i ? true : d)) })} />
            <NutNho chu="Sai" bat={!cau.dung[i]} mau="#d32f2f" nhan={`Ý ${'abcd'[i]} là Sai`} onClick={() => onChange({ ...cau, dung: cau.dung.map((d, k) => (k === i ? false : d)) })} />
          </div>
        ))}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', paddingLeft: 24, marginTop: 4, fontSize: '0.9rem' }}>
          <b>Cách chấm:</b>
          <NutNho chu="Theo bậc (10% · 25% · 50% · 100%)" bat={!cau.deu} nhan="Chấm theo bậc: đúng 1, 2, 3, 4 ý được 10%, 25%, 50%, 100% điểm câu" onClick={() => onChange({ ...cau, deu: false })} />
          <NutNho chu="Đúng ý nào tính ý đó (mỗi ý 25%)" bat={!!cau.deu} nhan="Mỗi ý đúng được 25% điểm câu" onClick={() => onChange({ ...cau, deu: true })} />
        </div>
      </div>
    );
  },
};
