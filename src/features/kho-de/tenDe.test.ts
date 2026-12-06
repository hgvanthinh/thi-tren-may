import { describe, it, expect } from 'vitest';
import { TEN_DE_TOI_DA, tenBanSao } from './tenDe';

describe('tên bản sao của đề', () => {
  it('thêm đuôi, đánh số khi trùng, không chồng đuôi', () => {
    expect(tenBanSao('KT Tin 10', [])).toBe('KT Tin 10 (bản sao)');
    expect(tenBanSao('KT Tin 10', ['KT Tin 10 (bản sao)'])).toBe('KT Tin 10 (bản sao 2)');
    expect(tenBanSao('KT Tin 10 (bản sao)', ['KT Tin 10 (bản sao)'])).toBe('KT Tin 10 (bản sao 2)');
    expect(tenBanSao('KT Tin 10 (bản sao 2)', ['KT Tin 10 (bản sao)', 'KT Tin 10 (bản sao 2)'])).toBe('KT Tin 10 (bản sao 3)');
  });
  it('tên dài vẫn không vượt giới hạn của luật', () => {
    const dsTen = ['x'.repeat(184) + ' (bản sao)', ...Array.from({ length: 98 }, (_, i) => 'x'.repeat(184) + ` (bản sao ${i + 2})`)];
    expect(tenBanSao('x'.repeat(TEN_DE_TOI_DA), dsTen).length).toBeLessThanOrEqual(TEN_DE_TOI_DA);
  });
});
