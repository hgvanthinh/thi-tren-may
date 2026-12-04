// Ba lệnh nóng: vào phòng, lưu (rev, kiểm gói, rời màn hình), nộp (idempotent).
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, vao, tl, maLoi, PHONG_A } from './chuan-bi';
import { MAY_1, MAY_2, type CsdlThu } from './nen-supabase';

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
});

const luu = (ve: string, rev: number, doi: unknown, suViec: unknown = []) =>
  csdl.goi<{ rev_may_chu: number; trang_thai: string; cho_giay: number; gio_may_chu: string; han_nop: string }>('anon', 'luu_bai', [ve, rev, doi, suViec]);
const baiCua = async (hs: string) =>
  (await csdl.chay<{ bai_lam: Record<string, unknown>; rev: number; trang_thai: string; roi_man_hinh: number; sai_ma: number }>(
    'service_role', 'select * from public.attempts where student_id = $1', [hs]))[0];

describe('vào phòng', () => {
  it('danh sách tên chỉ có id, họ tên, cờ đang thi', async () => {
    const ds = await csdl.goi<{ hoc_sinh: Record<string, unknown>[] }>('service_role', 'ds_ten_phong', [PHONG_A]);
    expect(ds.hoc_sinh).toHaveLength(3);
    for (const h of ds.hoc_sinh) expect(Object.keys(h).sort()).toEqual(['dang_thi', 'ho_ten', 'id']);
  });

  it('mã phòng sai hoặc ca không mở → PHONG_KHONG_CO', async () => {
    expect((await csdl.goi<{ loi: string }>('service_role', 'ds_ten_phong', ['999999'])).loi).toBe('PHONG_KHONG_CO');
    expect((await vao(csdl, '999999', ctx.a.hs[0].id, '1111')).loi).toBe('PHONG_KHONG_CO');
  });

  it('học sinh lớp khác không vào được phòng này', async () => {
    expect((await vao(csdl, PHONG_A, ctx.b.hs[0].id, '1111')).loi).toBe('DU_LIEU_SAI');
  });

  it('sai mã 4 lần còn lượt; lần 5 bị khoá; đúng mã sau đó vẫn bị khoá', async () => {
    const hs = ctx.a.hs[2].id;
    for (let i = 1; i <= 4; i++) expect(await vao(csdl, PHONG_A, hs, '0000')).toMatchObject({ loi: 'SAI_MA', con_lai: 5 - i });
    expect((await vao(csdl, PHONG_A, hs, '0000')).loi).toBe('BI_KHOA');
    expect((await vao(csdl, PHONG_A, hs, '3333')).loi).toBe('BI_KHOA');
    expect((await baiCua(hs)).sai_ma).toBe(5);
  });

  it('một tên chỉ thi trên một máy; cùng máy vào lại được', async () => {
    const hs = ctx.a.hs[0].id;
    const v1 = await vao(csdl, PHONG_A, hs, '1111', MAY_1);
    expect(v1.ve).toBeTruthy();
    expect((await vao(csdl, PHONG_A, hs, '1111', MAY_2)).loi).toBe('MAY_KHAC');
    expect((await vao(csdl, PHONG_A, hs, '1111', MAY_1)).ve).toBeTruthy();
    const ds = await csdl.goi<{ hoc_sinh: { id: string; dang_thi: boolean }[] }>('service_role', 'ds_ten_phong', [PHONG_A]);
    expect(ds.hoc_sinh.find((h) => h.id === hs)?.dang_thi).toBe(true);
  });
});

describe('lưu bài', () => {
  let ve: string;
  const hs = () => ctx.a.hs[1].id;
  beforeAll(async () => {
    ve = (await vao(csdl, PHONG_A, hs(), '2222', MAY_2)).ve;
  });

  it('ghi gộp các câu đổi, trả giờ máy chủ, hạn nộp, thời gian chờ', async () => {
    const r = await luu(ve, 1, { q1: tl('trac-nghiem', { chon: 0 }), q6: tl('tra-loi-ngan', { viet: 'friendly' }) });
    expect(r).toMatchObject({ rev_may_chu: 1, trang_thai: 'dang_lam', cho_giay: 20 });
    expect(Date.parse(r.gio_may_chu)).toBeGreaterThan(0);
    await luu(ve, 2, { q1: tl('trac-nghiem', { chon: 2 }) });
    const b = await baiCua(hs());
    expect(b.bai_lam).toEqual({ q1: tl('trac-nghiem', { chon: 2 }), q6: tl('tra-loi-ngan', { viet: 'friendly' }) });
  });

  it('gói đến trễ (rev cũ hơn) hoặc trùng không đè bài mới', async () => {
    expect((await luu(ve, 1, { q1: tl('trac-nghiem', { chon: 3 }) })).rev_may_chu).toBe(2);
    expect((await luu(ve, 2, { q1: tl('trac-nghiem', { chon: 3 }) })).rev_may_chu).toBe(2);
    expect((await baiCua(hs())).bai_lam.q1).toEqual(tl('trac-nghiem', { chon: 2 }));
  });

  it.each([
    ['không phải object', [1, 2]],
    ['câu không có trong đề', { q99: tl('trac-nghiem', { chon: 0 }) }],
    ['sai dạng câu', { q1: tl('tra-loi-ngan', { viet: 'x' }) }],
    ['thiếu câu trả lời', { q1: { type: 'trac-nghiem', v: 1 } }],
    ['một câu quá 2 KB', { q6: tl('tra-loi-ngan', { viet: 'x'.repeat(3000) }) }],
    ['gói quá 64 KB', Object.fromEntries(Array.from({ length: 199 }, (_, i) => [`q${i}`, tl('x', 'y'.repeat(400))]))],
  ])('gói sai (%s) → GOI_SAI, bài không đổi', async (_, doi) => {
    expect(await maLoi(luu(ve, 10, doi))).toBe('GOI_SAI');
    expect((await baiCua(hs())).rev).toBe(2);
  });

  it('sự việc quá nhiều hoặc sai kiểu → GOI_SAI', async () => {
    expect(await maLoi(luu(ve, 10, {}, Array.from({ length: 21 }, () => ({ loai: 'roi_man_hinh' }))))).toBe('GOI_SAI');
    expect(await maLoi(luu(ve, 10, {}, { loai: 'roi_man_hinh' }))).toBe('GOI_SAI');
  });

  it('rời màn hình đủ số lần giáo viên đặt (3) thì khoá bài; gửi lại cùng gói không đếm lần hai', async () => {
    await luu(ve, 3, {}, [{ loai: 'roi_man_hinh' }, { loai: 'mat_mang' }]);
    await luu(ve, 3, {}, [{ loai: 'roi_man_hinh' }]);
    expect((await baiCua(hs())).roi_man_hinh).toBe(1);
    const r = await luu(ve, 4, {}, [{ loai: 'roi_man_hinh' }, { loai: 'roi_man_hinh' }, { loai: 'loai_la' }]);
    expect(r.trang_thai).toBe('khoa');
    expect((await luu(ve, 5, { q2: tl('trac-nghiem', { chon: 1 }) })).trang_thai).toBe('khoa');
    expect((await baiCua(hs())).bai_lam.q2).toBeUndefined();
  });
});

describe('nộp bài', () => {
  let ve: string;
  beforeAll(async () => {
    ve = (await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1)).ve;
    await luu(ve, 1, { q1: tl('trac-nghiem', { chon: 0 }) });
  });

  it('nộp kèm gói cuối; nộp lần hai trả đúng biên nhận cũ, không ghi gói mới', async () => {
    const r1 = await csdl.goi<{ bien_nhan: string; so_cau_da_lam: number }>('anon', 'nop_bai', [ve, 2, { q2: tl('trac-nghiem', { chon: 1 }) }]);
    expect(r1.bien_nhan).toMatch(/^BN-111111-[0-9A-F]{6}$/);
    expect(r1.so_cau_da_lam).toBe(2);
    const r2 = await csdl.goi<{ bien_nhan: string }>('anon', 'nop_bai', [ve, 3, { q3: tl('trac-nghiem', { chon: 1 }) }]);
    expect(r2.bien_nhan).toBe(r1.bien_nhan);
    expect((await baiCua(ctx.a.hs[0].id)).bai_lam.q3).toBeUndefined();
  });

  it('đã nộp thì không lưu được nữa, vào lại báo DA_NOP kèm biên nhận', async () => {
    expect((await luu(ve, 9, { q4: tl('trac-nghiem', { chon: 1 }) })).rev_may_chu).toBe(2);
    expect(await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1)).toMatchObject({ loi: 'DA_NOP' });
  });
});
