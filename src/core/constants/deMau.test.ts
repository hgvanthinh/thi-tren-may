import { describe, expect, it } from 'vitest';
import { dongBangDe } from '../../features/de-thi';
import { chamBai } from '../../features/cham-diem';
import { DE_MAU, MOC_QUET_GOI } from './deMau';

describe('đề mẫu', () => {
  it('mở ca được: 12 trắc nghiệm, 2 đúng/sai, 4 trả lời ngắn, 7 điểm trên máy + 3 câu thực hành 3 điểm; bản học sinh không chứa đáp án', async () => {
    const d = await dongBangDe(DE_MAU.noi_dung);
    const dem = Object.values(d.ds_cau).reduce<Record<string, number>>((t, x) => ({ ...t, [x]: (t[x] ?? 0) + 1 }), {});
    expect(dem).toEqual({ 'trac-nghiem': 12, 'dung-sai': 2, 'tra-loi-ngan': 4 });
    expect(d.diem_toi_da).toBe(7);
    expect(d.diem_ngoai_may).toBe(3);
    expect(d.ban_hs.nhom.at(-1)!.cau.map((c) => c.type)).toEqual(['tu-luan', 'tu-luan', 'tu-luan']);
    expect(JSON.stringify(d.ban_hs)).not.toMatch(/"dung"|"dap_an"|"key"|1,62|Sketchpad"/);
  });
  it('trả lời ngắn nhận các cách viết thường gặp', async () => {
    const { ban_dap_an } = await dongBangDe(DE_MAU.noi_dung);
    const viet = (id: string, s: string) => chamBai({ [id]: { type: 'tra-loi-ngan', v: 1, a: { viet: s } } }, ban_dap_an).diem;
    expect([viet('q15', '1.62'), viet('q16', 'Geometer’s Sketchpad'), viet('q17', 'Sơ đồ tư duy'), viet('q18', '72')]).toEqual([0.5, 0.5, 0.5, 0.5]);
  });
  it('mốc quét gói có thật trong đề mẫu', () => {
    for (const m of MOC_QUET_GOI) expect(JSON.stringify(DE_MAU)).toContain(m);
  });
});
