// Ghép hàng chờ trên máy với phần quyết định của máy chủ: tái hiện "mở khoá xong bị khoá lại".
import { describe, it, expect } from 'vitest';
import type { BaiLamDoc } from '../../core/types/firestore';
import { xuLyLuu, xuLyMoKhoa } from '../../../functions/src/xuLy';
import { baiMoi, boLuotRoi, daXacNhan, ghiSuViec, taoGoi } from './xuLy';

describe('khoá rồi mở khoá', () => {
  it('lượt rời lúc đang khoá không làm khoá lại sau khi mở', () => {
    let may = baiMoi('b');
    let sv = { trangThai: 'dang_lam', rev: 0, suViecRev: 0, baiLam: {}, roiManHinh: 0, khoaSau: 3, hanNop: 1e12, may: 'm', theVe: 0 } as unknown as BaiLamDoc;
    const roi3 = () => { for (let i = 0; i < 3; i++) may = ghiSuViec(may, 'roi_man_hinh'); };
    const gui = () => {
      const goi = taoGoi(may);
      const x = xuLyLuu(sv, goi, {}, 1);
      sv = { ...sv, ...x.capNhat };
      const y = daXacNhan(may, goi.rev, x.ra.revMayChu);
      may = x.ra.trangThai === 'khoa' ? boLuotRoi(y) : y;
    };
    roi3();
    gui();
    expect(sv.trangThai).toBe('khoa');
    roi3(); // lượt ghi trước khi máy biết mình bị khoá
    gui();
    sv = { ...sv, ...xuLyMoKhoa(sv, false).capNhat };
    gui();
    expect(sv).toMatchObject({ trangThai: 'dang_lam', roiManHinh: 0 });
  });
});
