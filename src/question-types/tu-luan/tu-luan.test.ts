import { describe, expect, it } from 'vitest';
import { server } from './server';
import { nhap } from './import';

describe('tu-luan', () => {
  it('bản học sinh giữ đề và nơi làm; không nhận câu trả lời nào, luôn 0 điểm máy', () => {
    const { pub, key } = server.split({ de: 'Viết đoạn văn.', noi_lam: 'giay' });
    expect(pub).toEqual({ de: 'Viết đoạn văn.', noi_lam: 'giay' });
    for (const a of [{ viet: 'x' }, 'x', 1, {}]) {
      expect(server.answerSchema.safeParse(a).success).toBe(false);
      expect(server.grade(a, key, [], 1).tiLe).toBe(0);
    }
  });
  it('từ Word: chỉ nhận câu ở phần tự luận/thực hành', () => {
    const k = { so: 1, de: 'Tạo tệp Word.', pa: [] };
    expect(nhap.tuWord(k)).toBeNull();
    expect(nhap.tuWord({ ...k, ngoaiMay: 'may_tinh' })).toEqual({ src: { de: 'Tạo tệp Word.', noi_lam: 'may_tinh' } });
    expect(nhap.vanBan({ de: 'x', noi_lam: 'giay' }).ghiChu).toBe('Làm trên giấy kiểm tra');
  });
});
