import { describe, expect, it } from 'vitest';
import { choPhepHienDiem, deCoNghe } from './tinhChatDe';

describe('tính chất đề', () => {
  it('nhận ra đề có phần nghe', () => {
    expect(deCoNghe([{ ngu_lieu: null }, { ngu_lieu: { loai: 'passage' } }])).toBe(false);
    expect(choPhepHienDiem(['trac-nghiem', 'tu-luan'])).toBe(true);
    expect(choPhepHienDiem(['tu-luan'])).toBe(false);
    expect(deCoNghe([{ ngu_lieu: { loai: 'passage' } }, { ngu_lieu: { loai: 'audio' } }])).toBe(true);
  });
  it('chỉ cho xem điểm khi toàn trắc nghiệm và đúng/sai', () => {
    expect(choPhepHienDiem(['trac-nghiem', 'dung-sai'])).toBe(true);
    expect(choPhepHienDiem(['trac-nghiem', 'tra-loi-ngan'])).toBe(false);
    expect(choPhepHienDiem([])).toBe(false);
  });
});
