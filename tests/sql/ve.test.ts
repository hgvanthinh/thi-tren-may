// ARCHITECTURE 10.4 mục 2: vé học sinh X không ghi được bài Y; vé sai/hết hạn/ca đã kết thúc/quá hạn bị từ chối.
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, vao, tl, maLoi, PHONG_A, PHONG_B, GV_A } from './chuan-bi';
import { MAY_1, MAY_2, type CsdlThu } from './nen-supabase';

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
let veX: string;
let veY: string;
beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
  veX = (await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1)).ve;
  veY = (await vao(csdl, PHONG_A, ctx.a.hs[1].id, '2222', MAY_2)).ve;
});

const luu = (ve: string, rev: number, doi: unknown = { q1: tl('trac-nghiem', { chon: 1 }) }) =>
  csdl.goi<{ rev_may_chu: number; trang_thai: string }>('anon', 'luu_bai', [ve, rev, doi, []]);

describe('vé học sinh', () => {
  it('vé đúng ghi được đúng bài của mình', async () => {
    expect((await luu(veX, 1)).rev_may_chu).toBe(1);
    const [bai] = await csdl.chay<{ bai_lam: Record<string, unknown> }>('service_role',
      'select bai_lam from public.attempts where student_id = $1', [ctx.a.hs[0].id]);
    expect(bai.bai_lam.q1).toEqual(tl('trac-nghiem', { chon: 1 }));
  });

  it('vé X không ghi được bài Y: sửa phần mã bài trong vé làm hỏng chữ ký', async () => {
    const [, het, may, doi, ky] = veX.split('.');
    const idY = veY.split('.')[0];
    expect(await maLoi(luu([idY, het, may, doi, ky].join('.'), 2))).toBe('VE_SAI');
    const [baiY] = await csdl.chay<{ rev: number }>('service_role', 'select rev from public.attempts where student_id = $1', [ctx.a.hs[1].id]);
    expect(baiY.rev).toBe(0);
  });

  it('vé giả, vé sai khuôn, kéo dài hạn vé bị từ chối', async () => {
    const [id, het, may, doi, ky] = veX.split('.');
    expect(await maLoi(luu('abc', 2))).toBe('VE_SAI');
    expect(await maLoi(luu([id, String(Number(het) + 99999), may, doi, ky].join('.'), 2))).toBe('VE_SAI');
    expect(await maLoi(luu([id, het, may, String(Number(doi) + 1), ky].join('.'), 2))).toBe('VE_SAI');
    expect(await maLoi(luu([id, het, may, doi, ky.replace(/^./, (c) => (c === 'a' ? 'b' : 'a'))].join('.'), 2))).toBe('VE_SAI');
  });

  it('vé hết hạn bị từ chối', async () => {
    // Ký bằng quyền quản trị CSDL (không vai nào của API đọc được bí mật).
    const { rows } = await csdl.db.query<{ ve: string }>(
      `select private.ky_ve($1::uuid, extract(epoch from now() - interval '1 minute')::bigint, $2, 0) as ve`, [veX.split('.')[0], MAY_1]);
    expect(await maLoi(luu(rows[0].ve, 3))).toBe('VE_HET_HAN');
  });

  it('vé của máy cũ bị từ chối sau khi giáo viên cho đổi máy', async () => {
    const idX = veX.split('.')[0];
    await csdl.goi('authenticated', 'mo_khoa', [idX, true], GV_A);
    expect(await maLoi(luu(veX, 4))).toBe('MAY_KHAC');
    const moi = await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_2);
    expect(moi.bai_lam.q1).toEqual(tl('trac-nghiem', { chon: 1 }));
    expect(moi.rev).toBe(1);
    veX = moi.ve;
    expect((await luu(veX, 2)).rev_may_chu).toBe(2);
  });

  it('gói quá hạn nộp + 5 phút bị từ chối', async () => {
    await csdl.chay('service_role', `update public.sessions set han_nop = now() - interval '6 minutes' where id = $1`, [ctx.a.ca]);
    expect(await maLoi(luu(veY, 1))).toBe('QUA_HAN');
    expect(await maLoi(csdl.goi('anon', 'nop_bai', [veY, 1, {}]))).toBe('QUA_HAN');
    await csdl.chay('service_role', `update public.sessions set han_nop = now() - interval '4 minutes' where id = $1`, [ctx.a.ca]);
    expect((await luu(veY, 1)).rev_may_chu).toBe(1);
    await csdl.chay('service_role', `update public.sessions set han_nop = now() + interval '40 minutes' where id = $1`, [ctx.a.ca]);
  });

  it('vé của ca đã kết thúc bị từ chối khi lưu', async () => {
    const veB = (await vao(csdl, PHONG_B, ctx.b.hs[0].id, '1111')).ve;
    await csdl.chay('service_role', `update public.sessions set trang_thai = 'ket_thuc' where id = $1`, [ctx.b.ca]);
    expect(await maLoi(luu(veB, 1, {}))).toBe('CA_DONG');
    expect(await maLoi(csdl.goi('anon', 'nop_bai', [veB, 1, {}]))).toBe('CA_DONG');
  });

  it('anon không gọi được luu_bai để đọc bảng; giáo viên không gọi được luu_bai', async () => {
    expect(await maLoi(csdl.goi('authenticated', 'luu_bai', [veX, 9, {}, []], GV_A))).toMatch(/permission denied/);
  });
});
