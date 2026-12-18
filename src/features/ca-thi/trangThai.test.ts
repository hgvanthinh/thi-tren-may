import { describe, expect, it } from 'vitest';
import { AN_HAN_NOP_PHUT } from '../../core/constants/hangSo';
import { caDangMo } from './trangThai';

describe('caDangMo', () => {
  const HAN = 1_000_000;
  const AN_HAN = AN_HAN_NOP_PHUT * 60_000;
  it('ca mở, chưa quá hạn nộp + ân hạn: đang mở', () => {
    expect(caDangMo({ trangThai: 'mo', hanNop: HAN }, HAN)).toBe(true);
    expect(caDangMo({ trangThai: 'mo', hanNop: HAN }, HAN + AN_HAN)).toBe(true);
  });
  it('quá ân hạn hoặc đã kết thúc: không còn mở', () => {
    expect(caDangMo({ trangThai: 'mo', hanNop: HAN }, HAN + AN_HAN + 1)).toBe(false);
    expect(caDangMo({ trangThai: 'ket_thuc', hanNop: HAN }, HAN)).toBe(false);
  });
});
