import { describe, expect, it } from 'vitest';
import { cauLoi, LoiApp, maTuCauLoi } from './loi';

describe('maTuCauLoi', () => {
  it('đọc được mã khi Firebase SDK gắn thêm " [mã HTTP]" (lỗi xoá lớp hiện "Máy chủ đang bận")', () => {
    expect(maTuCauLoi('CA_DANG_MO [400]')).toBe('CA_DANG_MO');
    expect(maTuCauLoi('LOI_MAY_CHU [500]')).toBe('LOI_MAY_CHU');
  });
  it('vẫn đọc mã không kèm đuôi', () => {
    expect(maTuCauLoi('KHONG_CO')).toBe('KHONG_CO');
  });
  it('câu lỗi thường thì không phải mã', () => {
    expect(maTuCauLoi('Unknown backend error status: x [502]')).toBeNull();
    expect(maTuCauLoi(undefined)).toBeNull();
    expect(maTuCauLoi('')).toBeNull();
  });
});

describe('cauLoi', () => {
  it('sai mã phòng: câu cho học sinh nói rõ xem lại mã và hỏi thầy cô', () => {
    const cau = cauLoi(new LoiApp('PHONG_KHONG_CO'));
    expect(cau).toContain('mã phòng');
    expect(cau).toContain('hỏi thầy cô');
  });
  it('câu riêng của màn thay câu chung (ví dụ "Dữ liệu chưa đúng" ở trang vào phòng)', () => {
    expect(cauLoi(new LoiApp('DU_LIEU_SAI'), { DU_LIEU_SAI: 'Chưa vào được phòng thi.' })).toBe('Chưa vào được phòng thi.');
    expect(cauLoi(new LoiApp('DU_LIEU_SAI'))).toBe('Dữ liệu chưa đúng. Kiểm tra lại rồi thử lại.');
  });
});
