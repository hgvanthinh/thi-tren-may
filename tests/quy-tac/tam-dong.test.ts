// Tạm đóng trang (20/12/2026): cả trang giáo viên lẫn học sinh chỉ hiện thông báo, không tải app.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { THONG_BAO_TAM_DONG } from '../../src/core/constants/tamDong';

describe('tạm đóng trang', () => {
  it.each(['main-giao-vien.tsx', 'main-hoc-sinh.tsx'])('%s chỉ hiện thông báo', (tep) => {
    const ma = readFileSync(new URL(`../../src/${tep}`, import.meta.url), 'utf8');
    expect([...ma.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['./core/constants/tamDong']);
    expect(ma).toContain('hienThongBaoTamDong()');
  });

  it('thông báo có số liên hệ', () => expect(THONG_BAO_TAM_DONG).toContain('0363.357.745'));
});
