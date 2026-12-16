import { describe, expect, it } from 'vitest';
import { dongBangDe } from '../../features/de-thi';
import { DE_MAU, MOC_QUET_GOI } from './deMau';

describe('đề mẫu', () => {
  it('mở ca được: 28 câu, 7 điểm, bản học sinh không chứa đáp án', async () => {
    const d = await dongBangDe(DE_MAU.noi_dung);
    expect(Object.keys(d.ds_cau)).toHaveLength(28);
    expect(d.diem_toi_da).toBe(7);
    expect(JSON.stringify(d.ban_hs)).not.toMatch(/"dung"|"key"/);
  });
  it('mốc quét gói có thật trong đề mẫu', () => {
    for (const m of MOC_QUET_GOI) expect(JSON.stringify(DE_MAU)).toContain(m);
  });
});
