import { describe, it, expect } from 'vitest';
import { trangThaiGhe, demTheoLop, type DongTomTat } from '.';

const d = (x: Partial<DongTomTat>): DongTomTat => ({
  hoc_sinh_id: 'x', ho_ten: 'Tên Giả', bai_id: null, trang_thai: 'chua_vao', so_cau: 0, roi_man_hinh: 0, sai_ma: 0,
  mat_ket_noi: null, cho_may_gui: false, bien_nhan: null, diem: null, diem_toi_da: null, da_cham: false, ...x,
});

describe('trạng thái ghế trên sơ đồ phòng', () => {
  it.each([
    [d({}), 'wait', 'Chưa vào'],
    [d({ trang_thai: 'dang_lam', so_cau: 3 }), 'doing', 'Đang làm 3/7'],
    [d({ trang_thai: 'dang_lam', mat_ket_noi: true }), 'off', 'Mất kết nối'],
    [d({ trang_thai: 'khoa', roi_man_hinh: 3 }), 'pend', 'Khoá: rời màn hình 3 lần'],
    [d({ trang_thai: 'khoa', sai_ma: 5 }), 'pend', 'Khoá: sai mã 5 lần'],
    [d({ trang_thai: 'da_nop' }), 'done', 'Đã nộp'],
    [d({ trang_thai: 'da_nop', cho_may_gui: true }), 'sync', 'Chờ máy gửi bài'],
  ])('%#', (dong, lop, nhan) => expect(trangThaiGhe(dong, 7)).toMatchObject({ lop, nhan }));
  it('đếm theo trạng thái lúc đọc', () => {
    const dem = demTheoLop([d({}), d({ trang_thai: 'da_nop', roi_man_hinh: 1 }), d({ trang_thai: 'dang_lam' })], 7);
    expect(dem).toMatchObject({ wait: 1, done: 1, doing: 1, roi: 1 });
  });
});
