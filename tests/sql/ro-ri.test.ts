// ARCHITECTURE 10.4 mục 3: gọi mọi lệnh phía học sinh rồi quét phản hồi: không có đáp án, mã HS, mã cá nhân, bài bạn khác.
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, vao, tl, PHONG_A } from './chuan-bi';
import { MAY_1, MAY_2, type CsdlThu } from './nen-supabase';

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
const phanHoi: string[] = [];
const ghi = <T,>(x: T) => (phanHoi.push(JSON.stringify(x)), x);

beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
  // Học sinh Y lưu một đáp án đúng để kiểm X không thấy bài của Y.
  const y = ghi(await vao(csdl, PHONG_A, ctx.a.hs[1].id, '2222', MAY_2));
  ghi(await csdl.goi('anon', 'luu_bai', [y.ve, 1, { q7: tl('tra-loi-ngan', { viet: 'bai-cua-ban-Y' }) }, []]));

  ghi(await csdl.goi('service_role', 'ds_ten_phong', [PHONG_A]));
  ghi(await vao(csdl, PHONG_A, ctx.a.hs[0].id, '9999', MAY_1));
  const x = ghi(await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1));
  ghi(await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_2));
  ghi(await csdl.goi('anon', 'luu_bai', [x.ve, 1, { q1: tl('trac-nghiem', { chon: 3 }) }, [{ loai: 'roi_man_hinh' }]]));
  // Đã chấm (giả lập) và giáo viên cho xem điểm: phản hồi nộp có điểm nhưng vẫn không có đáp án.
  ghi(await csdl.goi('anon', 'nop_bai', [x.ve, 2, {}]));
  await csdl.chay('service_role', `update public.attempts set diem = 1, diem_toi_da = 10, cham_luc = now(), chi_tiet = '{"q1":{"tiLe":0}}' where student_id = $1`, [ctx.a.hs[0].id]);
  ghi(await csdl.goi('anon', 'nop_bai', [x.ve, 2, {}]));
  // Bản đề học sinh tải về (bản đóng băng) cũng phải sạch.
  phanHoi.push(JSON.stringify(ctx.de.ban_hs));
});

describe('không lọt dữ liệu nhạy cảm xuống máy học sinh', () => {
  it('không có mã HS', () => {
    for (const h of [...ctx.a.hs, ...ctx.b.hs]) for (const p of phanHoi) expect(p).not.toContain(h.ma_hs);
  });
  it('không có mã cá nhân (khoá hay giá trị)', () => {
    for (const p of phanHoi) {
      expect(p).not.toContain('ma_ca_nhan');
      for (const ma of ['"1111"', '"2222"', '"3333"']) expect(p).not.toContain(ma);
    }
  });
  it('không có đáp án hay cách chấm', () => {
    for (const p of phanHoi) {
      expect(p).not.toMatch(/"(dung|dap_an|key|ban_dap_an|chi_tiet|tiLe)"/);
      for (const da of ['friendly', '"to"']) expect(p.toLowerCase()).not.toContain(da);
    }
  });
  it('X không thấy bài của Y; không có teacher_id, id ca, mã băm bí mật', () => {
    const cuaX = phanHoi.slice(2);
    for (const p of cuaX) expect(p).not.toContain('bai-cua-ban-Y');
    for (const p of phanHoi) expect(p).not.toMatch(/teacher_id|gv-a-thu|gv-b-thu|session_id/);
  });
});
