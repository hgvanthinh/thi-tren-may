// Soạn câu trắc nghiệm: bấm vòng tròn đầu dòng để chọn đáp án đúng (khuôn ở server.ts: de, phuong_an 2..6, dung).
import type { DangCauSoan } from '../_contract/types';
import { NutNho, TruongChu } from '../_contract/TruongChu';
import { KHE_COT, cotPhuongAn } from '../_contract/trinhBay';

export interface Src {
  de: string;
  phuong_an: string[];
  dung: number;
}

export const soan: DangCauSoan<Src> = {
  id: 'trac-nghiem',
  version: 1,
  ten: 'Trắc nghiệm',
  moi: () => ({ de: '', phuong_an: ['', '', '', ''], dung: 0 }),
  kiem(c) {
    const pa = c.phuong_an.map((p) => p.trim());
    if (!c.de.trim()) return 'chưa có nội dung câu hỏi';
    if (pa.length < 2 || pa.length > 6) return 'cần từ 2 đến 6 phương án';
    if (pa.some((p) => !p)) return 'có phương án để trống';
    if (new Set(pa.map((p) => p.toLowerCase())).size < pa.length) return 'có hai phương án giống nhau';
    if (!Number.isInteger(c.dung) || c.dung < 0 || c.dung >= pa.length) return 'chưa chọn đáp án đúng';
    return null;
  },
  Soan({ cau, onChange, dau }) {
    const doiPa = (i: number, v: string) => onChange({ ...cau, phuong_an: cau.phuong_an.map((p, k) => (k === i ? v : p)) });
    const xoaPa = (i: number) => onChange({ ...cau, phuong_an: cau.phuong_an.filter((_, k) => k !== i), dung: i < cau.dung ? cau.dung - 1 : i === cau.dung ? -1 : cau.dung });
    return (
      <div>
        <TruongChu anh dau={dau} value={cau.de} onChange={(de) => onChange({ ...cau, de })} placeholder="Nội dung câu hỏi (chỗ trống viết ___)" nhan="Nội dung câu hỏi" />
        <div style={{ display: 'grid', gridTemplateColumns: cotPhuongAn(cau.phuong_an), columnGap: KHE_COT }}>
          {cau.phuong_an.map((p, i) => (
            <div key={i} className="phuong-an" style={{ display: 'flex', gap: 6, alignItems: 'baseline', position: 'relative' }}>
              <NutNho chu={i === cau.dung ? '✓' : '\u00a0'} bat={i === cau.dung} nhan={`Đặt phương án ${'ABCDEF'[i]} làm đáp án đúng`} onClick={() => onChange({ ...cau, dung: i })} />
              <span>{'ABCDEF'[i]}.</span>
              <TruongChu anh value={p} onChange={(v) => doiPa(i, v)} placeholder={`Phương án ${'ABCDEF'[i]}`} />
              <span className="nut-phuong-an" style={{ position: 'absolute', right: 0, top: 0, display: 'flex', gap: 2 }}>
                {i === cau.phuong_an.length - 1 && i < 5 && <NutNho chu="+" nhan="Thêm phương án" onClick={() => onChange({ ...cau, phuong_an: [...cau.phuong_an, ''] })} />}
                {cau.phuong_an.length > 2 && <NutNho chu="×" nhan={`Xoá phương án ${'ABCDEF'[i]}`} onClick={() => xoaPa(i)} />}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  },
};
