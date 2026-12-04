// Hàm giáo viên + hàng đợi chấm + hằng số SQL khớp hang-so.ts.
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, vao, tl, maLoi, PHONG_A, GV_A } from './chuan-bi';
import { MAY_1, MAY_2, type CsdlThu } from './nen-supabase';
import { chamBai } from '../../src/modules/cham-diem';
import { SO_LAN_SAI_MA, AN_HAN_NOP_PHUT, LUU_MOI_GIAY } from '../../src/dung-chung/hang-so';

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
});

type HocSinhTomTat = { hoc_sinh_id: string; bai_id: string | null; trang_thai: string; so_cau: number; roi_man_hinh: number; mat_ket_noi: boolean | null; cho_may_gui: boolean; diem: number | null; da_cham: boolean };
const tomTat = () => csdl.goi<{ hoc_sinh: HocSinhTomTat[]; so_cau: number; trang_thai_ca: string }>('authenticated', 'tom_tat_ca', [ctx.a.ca], GV_A);
const cua = async (i: number) => (await tomTat()).hoc_sinh.find((h) => h.hoc_sinh_id === ctx.a.hs[i].id)!;

/** Một vòng máy chấm: nhận mẻ, chấm bằng mã dạng câu thật, ghi điểm. */
async function chayMayCham() {
  const me = await csdl.goi<{ bai: { id: string; ca: string; bai_lam: never; the: string }[]; dap_an: Record<string, { dap_an: never; chap_nhan: Record<string, string[]> }> }>('service_role', 'lay_me_cham', [ctx.a.ca, 200]);
  const kq = me.bai.map((b) => {
    const r = chamBai(b.bai_lam, me.dap_an[b.ca].dap_an, me.dap_an[b.ca].chap_nhan);
    return { id: b.id, the: b.the, diem: r.diem, diem_toi_da: r.diem_toi_da, chi_tiet: r.chi_tiet };
  });
  return { so: me.bai.length, ghi: await csdl.goi<number>('service_role', 'ghi_diem', [kq]) };
}

describe('hằng số SQL khớp src/dung-chung/hang-so.ts', () => {
  it('số lần sai mã, ân hạn nộp, chu kỳ lưu', async () => {
    const { rows } = await csdl.db.query<{ sai: number; an_han: number; luu: number }>(
      `select private.so_lan_sai_ma() sai, extract(epoch from private.an_han_nop())::int / 60 an_han, private.luu_moi_giay() luu`);
    expect(rows[0]).toEqual({ sai: SO_LAN_SAI_MA, an_han: AN_HAN_NOP_PHUT, luu: LUU_MOI_GIAY });
  });
});

describe('theo dõi, mở khoá, kết thúc ca, chấm', () => {
  let ve0: string;
  let ve1: string;
  beforeAll(async () => {
    ve0 = (await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111', MAY_1)).ve;
    ve1 = (await vao(csdl, PHONG_A, ctx.a.hs[1].id, '2222', MAY_2)).ve;
  });

  it('tóm tắt có đủ học sinh của lớp (cả em chưa vào), số câu của đề', async () => {
    const t = await tomTat();
    expect(t.so_cau).toBe(7);
    expect(t.hoc_sinh.map((h) => h.trang_thai).sort()).toEqual(['chua_vao', 'dang_lam', 'dang_lam']);
  });

  it('máy im quá 60 giây hiện mất kết nối', async () => {
    await csdl.chay('service_role', `update public.attempts set lan_cuoi = now() - interval '61 seconds' where student_id = $1`, [ctx.a.hs[1].id]);
    expect((await cua(1)).mat_ket_noi).toBe(true);
    expect((await cua(0)).mat_ket_noi).toBe(false);
  });

  it('mở khoá sau khi bị khoá vì rời màn hình: cùng máy làm tiếp, ghi nhật ký', async () => {
    await csdl.goi('anon', 'luu_bai', [ve0, 1, { q1: tl('trac-nghiem', { chon: 0 }) }, [{ loai: 'roi_man_hinh' }, { loai: 'roi_man_hinh' }, { loai: 'roi_man_hinh' }]]);
    const b = await cua(0);
    expect(b.trang_thai).toBe('khoa');
    await csdl.goi('authenticated', 'mo_khoa', [b.bai_id, false], GV_A);
    expect((await cua(0)).trang_thai).toBe('dang_lam');
    const r = await csdl.goi<{ rev_may_chu: number }>('anon', 'luu_bai', [ve0, 2, { q2: tl('trac-nghiem', { chon: 1 }) }, []]);
    expect(r.rev_may_chu).toBe(2);
    const nk = await csdl.chay('authenticated', `select loai from public.attempt_events where loai = 'mo_khoa'`, [], GV_A);
    expect(nk).toHaveLength(1);
  });

  it('kết thúc ca chốt bài đang làm; máy gửi gói cuối muộn (trong ân hạn) vẫn được nhận', async () => {
    expect(await csdl.goi<number>('authenticated', 'ket_thuc_ca', [ctx.a.ca], GV_A)).toBe(2);
    const t = await tomTat();
    expect(t.trang_thai_ca).toBe('ket_thuc');
    expect((await cua(1)).cho_may_gui).toBe(true);
    expect(await maLoi(csdl.goi('anon', 'luu_bai', [ve1, 1, {}, []]))).toBe('CA_DONG');
    const nop = await csdl.goi<{ bien_nhan: string }>('anon', 'nop_bai', [ve1, 1, { q6: tl('tra-loi-ngan', { viet: 'than' }) }]);
    expect(nop.bien_nhan).toMatch(/^BN-/);
    expect((await cua(1)).cho_may_gui).toBe(false);
    expect((await cua(1)).so_cau).toBe(1);
    expect(await csdl.goi<number>('authenticated', 'ket_thuc_ca', [ctx.a.ca], GV_A)).toBe(0);
  });

  it('máy chấm: chấm hết hàng đợi, không chấm trùng, điểm khớp mã chấm', async () => {
    expect(await chayMayCham()).toEqual({ so: 2, ghi: 2 });
    expect(await chayMayCham()).toEqual({ so: 0, ghi: 0 });
    expect((await cua(0)).diem).toBe(2);
    expect((await cua(1)).diem).toBe(0);
  });

  it('kết quả của mẻ cũ bị bỏ nếu bài bị đưa về chấm lại giữa chừng', async () => {
    await csdl.chay('service_role', `update public.attempts set cham_luc = null where session_id = $1`, [ctx.a.ca]);
    const me = await csdl.goi<{ bai: { id: string; the: string }[] }>('service_role', 'lay_me_cham', [ctx.a.ca, 200]);
    expect((await csdl.goi<{ bai: unknown[] }>('service_role', 'lay_me_cham', [ctx.a.ca, 200])).bai).toHaveLength(0);
    await csdl.chay('service_role', `update public.attempts set dang_cham_luc = null where session_id = $1`, [ctx.a.ca]);
    const ghi = await csdl.goi<number>('service_role', 'ghi_diem', [me.bai.map((b) => ({ id: b.id, the: b.the, diem: 9, diem_toi_da: 10, chi_tiet: {} }))]);
    expect(ghi).toBe(0);
    await chayMayCham();
  });

  it('thêm cách viết được chấp nhận → chấm lại cả ca (FR-032)', async () => {
    await csdl.goi('authenticated', 'them_dap_an', [ctx.a.ca, 'q6', 'than'], GV_A);
    expect((await cua(1)).da_cham).toBe(false);
    await chayMayCham();
    expect((await cua(1)).diem).toBe(2);
    expect(await maLoi(csdl.goi('authenticated', 'them_dap_an', [ctx.a.ca, 'q99', 'x'], GV_A))).toBe('DU_LIEU_SAI');
  });

  it('cho đổi máy sau khi sai mã 5 lần', async () => {
    for (let i = 0; i < 5; i++) await vao(csdl, '222222', ctx.b.hs[2].id, '0000');
    const [b] = await csdl.chay<{ id: string; trang_thai: string }>('service_role', 'select id, trang_thai from public.attempts where student_id = $1', [ctx.b.hs[2].id]);
    expect(b.trang_thai).toBe('khoa');
    await csdl.goi('authenticated', 'mo_khoa', [b.id, true], 'gv-b-thu');
    expect((await vao(csdl, '222222', ctx.b.hs[2].id, '3333', MAY_2)).ve).toBeTruthy();
  });
});
