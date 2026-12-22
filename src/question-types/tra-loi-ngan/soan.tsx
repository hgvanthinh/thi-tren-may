// Soạn câu trả lời ngắn: đề bài và các đáp án chấp nhận (khuôn ở server.ts: de, dap_an ≥ 1).
import type { DangCauSoan } from '../_contract/types';
import { NutNho, TruongChu } from '../_contract/TruongChu';
import { DO_DAI_TRA_LOI_NGAN } from '../../core/constants/hangSo';

export interface Src {
  de: string;
  dap_an: string[];
}

const TOI_DA = 10;

export const soan: DangCauSoan<Src> = {
  id: 'tra-loi-ngan',
  version: 1,
  ten: 'Trả lời ngắn',
  moi: () => ({ de: '', dap_an: [''] }),
  kiem(c) {
    const da = c.dap_an.map((d) => d.trim());
    if (!c.de.trim()) return 'chưa có nội dung câu hỏi';
    if (da.length < 1 || da.length > TOI_DA) return `cần từ 1 đến ${TOI_DA} đáp án`;
    if (da.some((d) => !d)) return 'có đáp án để trống';
    if (da.some((d) => d.length > DO_DAI_TRA_LOI_NGAN)) return `đáp án dài quá ${DO_DAI_TRA_LOI_NGAN} ký tự`;
    return null;
  },
  Soan({ cau, onChange, dau }) {
    return (
      <div>
        <TruongChu anh dau={dau} value={cau.de} onChange={(de) => onChange({ ...cau, de })} placeholder="Nội dung câu hỏi (chỗ trống viết ___)" nhan="Nội dung câu hỏi" />
        {cau.dap_an.map((d, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'baseline', paddingLeft: 24 }}>
            <b style={{ color: '#2e7d32', whiteSpace: 'nowrap' }}>{i === 0 ? 'Đáp án:' : 'hoặc:'}</b>
            <TruongChu value={d} onChange={(v) => onChange({ ...cau, dap_an: cau.dap_an.map((t, k) => (k === i ? v : t)) })} placeholder="Đáp án chấp nhận" />
            <NutNho chu="×" nhan={`Xoá đáp án ${i + 1}`} tat={cau.dap_an.length <= 1} onClick={() => onChange({ ...cau, dap_an: cau.dap_an.filter((_, k) => k !== i) })} />
          </div>
        ))}
        {cau.dap_an.length < TOI_DA && (
          <div className="thao-tac" style={{ paddingLeft: 24, marginTop: 4 }}>
            <NutNho chu="+ Thêm đáp án khác" nhan="Thêm đáp án chấp nhận khác" onClick={() => onChange({ ...cau, dap_an: [...cau.dap_an, ''] })} />
          </div>
        )}
      </div>
    );
  },
};
