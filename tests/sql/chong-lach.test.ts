// Các đường lách do lượt soát chéo (Codex, 03/12/2026) chỉ ra: mỗi lỗi một test để không quay lại.
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, vao, tl, maLoi, PHONG_A, PHONG_B, GV_A, GV_B } from './chuan-bi';
import { MAY_1, MAY_2, type CsdlThu } from './nen-supabase';

const MAY_3 = '33333333-3333-4333-8333-333333333333';

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
});

const luu = (ve: string, rev: number, doi: unknown = {}, suViec: unknown = []) =>
  csdl.goi<{ rev_may_chu: number; trang_thai: string }>('anon', 'luu_bai', [ve, rev, doi, suViec]);
const baiCua = async (hs: string) =>
  (await csdl.chay<{ id: string; trang_thai: string; sai_ma: number; roi_man_hinh: number; bai_lam: Record<string, unknown> }>(
    'service_role', 'select * from public.attempts where student_id = $1', [hs]))[0];

describe('vào phòng', () => {
  it('máy lạ nhập sai mã nhiều lần không khoá được bài đang làm, cũng không dò được mã', async () => {
    const hs = ctx.a.hs[0].id;
    const ve = (await vao(csdl, PHONG_A, hs, '1111', MAY_1)).ve;
    for (let i = 0; i < 7; i++) expect((await vao(csdl, PHONG_A, hs, '0000', MAY_2)).loi).toBe('MAY_KHAC');
    expect((await vao(csdl, PHONG_A, hs, '1111', MAY_2)).loi).toBe('MAY_KHAC');
    expect(await baiCua(hs)).toMatchObject({ trang_thai: 'dang_lam', sai_ma: 0 });
    expect((await luu(ve, 1, { q1: tl('trac-nghiem', { chon: 0 }) })).trang_thai).toBe('dang_lam');
  });

  it('bài đã nộp: sai mã không trả biên nhận, không đổi trạng thái; đúng mã mới trả biên nhận', async () => {
    const hs = ctx.a.hs[1].id;
    const ve = (await vao(csdl, PHONG_A, hs, '2222', MAY_2)).ve;
    const { bien_nhan } = await csdl.goi<{ bien_nhan: string }>('anon', 'nop_bai', [ve, 1, {}]);
    const sai = await vao(csdl, PHONG_A, hs, '0000', MAY_3);
    expect(sai.loi).toBe('SAI_MA');
    expect(sai.bien_nhan).toBeUndefined();
    expect((await baiCua(hs)).trang_thai).toBe('da_nop');
    expect(await vao(csdl, PHONG_A, hs, '2222', MAY_3)).toMatchObject({ loi: 'DA_NOP', bien_nhan });
  });

  it('sai mã đủ 5 lần ở bài đã nộp: bị chặn dò tiếp nhưng bài vẫn là đã nộp', async () => {
    const hs = ctx.a.hs[1].id;
    for (let i = 0; i < 5; i++) await vao(csdl, PHONG_A, hs, '0000', MAY_3);
    expect((await vao(csdl, PHONG_A, hs, '2222', MAY_3)).loi).toBe('BI_KHOA');
    expect((await baiCua(hs)).trang_thai).toBe('da_nop');
  });

  it('ca quá hạn nộp + ân hạn thì thôi trả danh sách tên', async () => {
    await csdl.chay('service_role', `update public.sessions set han_nop = now() - interval '6 minutes' where id = $1`, [ctx.b.ca]);
    expect((await csdl.goi<{ loi: string }>('service_role', 'ds_ten_phong', [PHONG_B])).loi).toBe('HET_GIO');
    await csdl.chay('service_role', `update public.sessions set han_nop = now() + interval '40 minutes' where id = $1`, [ctx.b.ca]);
  });
});

describe('đổi máy và vé cũ', () => {
  it('đổi máy A → B → A: vé đầu tiên của máy A không dùng lại được', async () => {
    const hs = ctx.b.hs[0].id;
    const veA1 = (await vao(csdl, PHONG_B, hs, '1111', MAY_1)).ve;
    const id = veA1.split('.')[0];
    await csdl.goi('authenticated', 'mo_khoa', [id, true], GV_B);
    expect((await vao(csdl, PHONG_B, hs, '1111', MAY_2)).ve).toBeTruthy();
    await csdl.goi('authenticated', 'mo_khoa', [id, true], GV_B);
    const veA2 = (await vao(csdl, PHONG_B, hs, '1111', MAY_1)).ve;
    expect(await maLoi(luu(veA1, 1, { q1: tl('trac-nghiem', { chon: 0 }) }))).toBe('MAY_KHAC');
    expect(await maLoi(csdl.goi('anon', 'nop_bai', [veA1, 1, {}]))).toBe('MAY_KHAC');
    expect((await luu(veA2, 1, { q1: tl('trac-nghiem', { chon: 0 }) })).rev_may_chu).toBe(1);
  });

  it('kết thúc ca khi bài đang chờ đổi máy: bài vẫn được chốt và vào hàng chấm', async () => {
    const hs = ctx.b.hs[1].id;
    const ve = (await vao(csdl, PHONG_B, hs, '2222', MAY_2)).ve;
    await luu(ve, 1, { q2: tl('trac-nghiem', { chon: 1 }) });
    await csdl.goi('authenticated', 'mo_khoa', [ve.split('.')[0], true], GV_B);
    await csdl.goi<number>('authenticated', 'ket_thuc_ca', [ctx.b.ca], GV_B);
    const b = await baiCua(hs);
    expect(b.trang_thai).toBe('da_nop');
    expect(b.bai_lam.q2).toBeTruthy();
    const me = await csdl.goi<{ bai: { id: string }[] }>('service_role', 'lay_me_cham', [ctx.b.ca, 200]);
    expect(me.bai.map((x) => x.id)).toContain(b.id);
  });

  it('kết thúc ca không chốt học sinh chưa từng vào', async () => {
    expect((await baiCua(ctx.b.hs[2].id))).toBeUndefined();
  });
});

describe('sự việc gửi lại', () => {
  it('gói sau mang lại sự việc cũ (chưa xác nhận) không bị đếm hai lần', async () => {
    const hs = ctx.a.hs[2].id;
    const ve = (await vao(csdl, PHONG_A, hs, '3333', MAY_3)).ve;
    await luu(ve, 1, {}, [{ loai: 'roi_man_hinh', luc: 'x', rev: 1 }]);
    await luu(ve, 2, { q1: tl('trac-nghiem', { chon: 0 }) }, [{ loai: 'roi_man_hinh', luc: 'x', rev: 1 }]);
    expect((await baiCua(hs)).roi_man_hinh).toBe(1);
    await luu(ve, 4, {}, [{ loai: 'roi_man_hinh', luc: 'x', rev: 1 }, { loai: 'roi_man_hinh', luc: 'y', rev: 3 }]);
    expect((await baiCua(hs)).roi_man_hinh).toBe(2);
  });
});

describe('giáo viên', () => {
  it('đề hoặc lớp đã có ca thi thì không xoá được; bài đã làm còn nguyên', async () => {
    const [de] = await csdl.chay<{ id: string }>('authenticated', 'select id from public.exams limit 1', [], GV_A);
    const [lop] = await csdl.chay<{ id: string }>('authenticated', 'select id from public.classes limit 1', [], GV_A);
    expect(await maLoi(csdl.chay('authenticated', 'delete from public.exams where id = $1', [de.id], GV_A))).toMatch(/foreign key/);
    expect(await maLoi(csdl.chay('authenticated', 'delete from public.classes where id = $1', [lop.id], GV_A))).toMatch(/foreign key/);
    expect(await baiCua(ctx.a.hs[0].id)).toBeTruthy();
  });

  it('xoá cả tài khoản giáo viên vẫn dọn hết dây chuyền', async () => {
    await csdl.chay('service_role', 'delete from public.teachers where id = $1', [GV_B]);
    expect(await csdl.chay('service_role', 'select 1 from public.attempts where teacher_id = $1', [GV_B])).toHaveLength(0);
  });

  it('bài bị đưa về chấm lại thì tóm tắt không hiện điểm cũ', async () => {
    const ve = (await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1)).ve;
    await csdl.goi('anon', 'nop_bai', [ve, 2, {}]);
    await csdl.chay('service_role', `update public.attempts set diem = 5, diem_toi_da = 10, cham_luc = now() where student_id = $1`, [ctx.a.hs[0].id]);
    await csdl.goi('authenticated', 'them_dap_an', [ctx.a.ca, 'q6', 'nice'], GV_A);
    const t = await csdl.goi<{ hoc_sinh: { hoc_sinh_id: string; diem: number | null; da_cham: boolean }[] }>('authenticated', 'tom_tat_ca', [ctx.a.ca], GV_A);
    expect(t.hoc_sinh.find((h) => h.hoc_sinh_id === ctx.a.hs[0].id)).toMatchObject({ diem: null, da_cham: false });
  });
});

describe('quyền mặc định', () => {
  it('hàm tạo sau này không tự mở EXECUTE cho anon/authenticated (kể cả qua PUBLIC)', async () => {
    await csdl.db.exec('create function public._ham_moi() returns int language sql as $$ select 1 $$;');
    const { rows } = await csdl.db.query<{ anon: boolean; auth: boolean }>(
      `select has_function_privilege('anon', 'public._ham_moi()', 'EXECUTE') anon, has_function_privilege('authenticated', 'public._ham_moi()', 'EXECUTE') auth`);
    expect(rows[0]).toEqual({ anon: false, auth: false });
    await csdl.db.exec('drop function public._ham_moi();');
  });
});
