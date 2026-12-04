import { describe, it, expect } from 'vitest';
import { chamBai } from '.';
import { dongBangDe } from '../de-thi';
import { DE_MAU } from '../../core/constants/deMau';

const tl = (type: string, a: unknown) => ({ type, v: 1, a });

describe('chấm một bài theo đề mẫu (SC-005)', async () => {
  const { ban_dap_an } = await dongBangDe(DE_MAU.noi_dung);
  it('bài đúng hết được 10', () => {
    const bai = {
      q1: tl('trac-nghiem', { chon: 0 }), q2: tl('trac-nghiem', { chon: 1 }), q3: tl('trac-nghiem', { chon: 1 }), q4: tl('trac-nghiem', { chon: 1 }),
      q5: tl('dung-sai', { chon: [false, true, true, false] }), q6: tl('tra-loi-ngan', { viet: 'Friendly' }), q7: tl('tra-loi-ngan', { viet: 'to' }),
    };
    expect(chamBai(bai, ban_dap_an)).toMatchObject({ diem: 10, diem_toi_da: 10, diem_10: 10 });
  });
  it('bỏ trống được 0; đúng/sai 3 ý đúng được 1; câu khác dạng được 0', () => {
    expect(chamBai(null, ban_dap_an).diem).toBe(0);
    const r = chamBai({ q5: tl('dung-sai', { chon: [false, true, true, true] }), q1: tl('tra-loi-ngan', { viet: 'on' }) }, ban_dap_an);
    expect(r.chi_tiet.q5.diem).toBe(1);
    expect(r.chi_tiet.q1.diem).toBe(0);
    expect(r.diem).toBe(1);
  });
  it('cách viết được chấp nhận thêm sau làm tăng điểm', () => {
    const bai = { q7: tl('tra-loi-ngan', { viet: 'than' }) };
    expect(chamBai(bai, ban_dap_an).diem).toBe(0);
    expect(chamBai(bai, ban_dap_an, { q7: ['than'] }).diem).toBe(2);
  });
});
