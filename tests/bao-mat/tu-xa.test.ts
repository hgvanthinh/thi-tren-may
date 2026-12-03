// Kiểm bảo mật 10.4 chạy thẳng lên project Supabase THỬ (cần .env.local có URL, khoá anon, khoá service_role;
// thiếu thì tự bỏ qua). Dữ liệu thử là tên giả, dọn sạch sau khi chạy. Không chạy trên project có dữ liệu thật.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { loadEnv } from 'vite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { dongBangDe } from '../../src/modules/de-thi';
import { DE_MAU } from '../../src/dung-chung/de-mau';

const env = loadEnv('development', process.cwd(), '');
const URL_SB = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
const coMayChu = Boolean(URL_SB && ANON && SERVICE);
const tuyChon = { auth: { persistSession: false, autoRefreshToken: false } };

const BANG = ['teachers', 'classes', 'students', 'exams', 'exam_snapshots', 'sessions', 'attempts', 'attempt_events', 'accepted_answers'];

describe.skipIf(!coMayChu)('bảo mật trên project Supabase thử', () => {
  let mayChu: SupabaseClient;
  let anon: SupabaseClient;
  const gv: { c: SupabaseClient; id: string }[] = [];
  const ca: { id: string; ma: string; hs: { id: string; ma_hs: string }[] }[] = [];
  const phanHoi: string[] = [];
  const PIN = ['4826', '5937'];

  async function vaoPhong(than: Record<string, unknown>) {
    const r = await fetch(`${URL_SB}/functions/v1/vao-phong`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${ANON}` }, body: JSON.stringify(than),
    });
    const t = await r.text();
    phanHoi.push(t);
    return { status: r.status, du: JSON.parse(t) };
  }

  beforeAll(async () => {
    mayChu = createClient(URL_SB, SERVICE, tuyChon);
    anon = createClient(URL_SB, ANON, tuyChon);
    const de = await dongBangDe(DE_MAU.noi_dung);
    for (let i = 0; i < 2; i++) {
      const c = createClient(URL_SB, ANON, tuyChon);
      const { data, error } = await c.auth.signInAnonymously();
      if (error) throw new Error('Cần bật "Allow anonymous sign-ins" trong Supabase Auth', { cause: error });
      const id = data.user!.id;
      gv.push({ c, id });
      await c.from('teachers').insert({ id, ten: 'GV thử bảo mật ' + i });
      const { data: lop } = await c.from('classes').insert({ teacher_id: id, ten: 'Lớp thử', nam_hoc: '2026-2027' }).select('id').single();
      const { data: hs } = await c.from('students').insert([
        { class_id: lop!.id, teacher_id: id, ma_hs: `BMX${i}${Date.now()}`, ho_ten: 'Học Sinh Thử X', ma_ca_nhan: PIN[0] },
        { class_id: lop!.id, teacher_id: id, ma_hs: `BMY${i}${Date.now()}`, ho_ten: 'Học Sinh Thử Y', ma_ca_nhan: PIN[1] },
      ]).select('id, ma_hs');
      const { data: exam } = await c.from('exams').insert({ teacher_id: id, ten: 'Đề thử', noi_dung: DE_MAU.noi_dung }).select('id').single();
      const { data: snap } = await mayChu.from('exam_snapshots').insert({
        exam_id: exam!.id, teacher_id: id, ban_hs: de.ban_hs, ban_dap_an: de.ban_dap_an, ds_cau: de.ds_cau, diem_toi_da: de.diem_toi_da, ma_bam: de.ma_bam,
      }).select('id').single();
      const ma = String(800000 + Math.floor(Math.random() * 99999));
      const { data: s, error: loiCa } = await mayChu.from('sessions').insert({
        teacher_id: id, snapshot_id: snap!.id, class_id: lop!.id, ten: 'Ca thử bảo mật', ma_phong: ma, thoi_luong_phut: 30,
        han_nop: new Date(Date.now() + 30 * 60000).toISOString(), de_url: 'https://kho.invalid/de.json', cai_dat: { khoa_sau: 0 },
      }).select('id').single();
      if (loiCa) throw loiCa;
      ca.push({ id: s!.id, ma, hs: hs! });
    }
  });

  afterAll(async () => {
    for (const g of gv) {
      await mayChu.from('teachers').delete().eq('id', g.id);
      await mayChu.auth.admin.deleteUser(g.id);
    }
  });

  it('kiem_bao_mat() không báo vi phạm', async () => {
    const { data, error } = await mayChu.rpc('kiem_bao_mat');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it.each(BANG)('khoá anon đọc bảng %s không nhận được dòng nào', async (bang) => {
    const { data } = await anon.from(bang).select('*').limit(5);
    expect(data ?? []).toEqual([]);
  });

  it('khoá anon không gọi được hàm nội bộ', async () => {
    for (const [ham, ts] of [['ds_ten_phong', { p_ma_phong: ca[0].ma }], ['lay_me_cham', {}], ['kiem_bao_mat', {}]] as const) {
      const { error } = await anon.rpc(ham, ts);
      expect(error, ham).not.toBeNull();
    }
  });

  it('giáo viên A không đọc/sửa được lớp, học sinh, ca của B', async () => {
    const [a, b] = gv;
    for (const bang of ['classes', 'students', 'exams', 'sessions']) {
      const { data } = await a.c.from(bang).select('teacher_id');
      expect(data!.every((d) => d.teacher_id === a.id), bang).toBe(true);
    }
    const { data: sua } = await a.c.from('classes').update({ ten: 'hack' }).eq('teacher_id', b.id).select('id');
    expect(sua).toEqual([]);
    const { error } = await a.c.rpc('tom_tat_ca', { p_ca: ca[1].id });
    expect(error?.message).toBe('KHONG_CO');
  });

  it('vé học sinh: đúng người ghi được, vé X sửa thành Y bị từ chối, vé giả bị từ chối', async () => {
    const x = await vaoPhong({ buoc: 'vao', ma_phong: ca[0].ma, hoc_sinh: ca[0].hs[0].id, ma_ca_nhan: PIN[0], may: crypto.randomUUID() });
    const y = await vaoPhong({ buoc: 'vao', ma_phong: ca[0].ma, hoc_sinh: ca[0].hs[1].id, ma_ca_nhan: PIN[1], may: crypto.randomUUID() });
    expect(x.status).toBe(200);
    const doi = { q1: { type: 'trac-nghiem', v: 1, a: { chon: 1 } } };
    const ok = await anon.rpc('luu_bai', { p_ve: x.du.ve, p_rev: 1, p_doi: doi, p_su_viec: [] });
    expect(ok.error).toBeNull();
    phanHoi.push(JSON.stringify(ok.data));
    const [, het, may, ky] = x.du.ve.split('.');
    const gia = [y.du.ve.split('.')[0], het, may, ky].join('.');
    expect((await anon.rpc('luu_bai', { p_ve: gia, p_rev: 2, p_doi: doi, p_su_viec: [] })).error?.message).toBe('VE_SAI');
    expect((await anon.rpc('luu_bai', { p_ve: 'gia.123.abc.def', p_rev: 2, p_doi: doi, p_su_viec: [] })).error?.message).toBe('VE_SAI');
  });

  it('sai mã cá nhân bị từ chối; ca đã kết thúc thì vé bị từ chối', async () => {
    const sai = await vaoPhong({ buoc: 'vao', ma_phong: ca[1].ma, hoc_sinh: ca[1].hs[0].id, ma_ca_nhan: '0001', may: crypto.randomUUID() });
    expect(sai.du.loi).toBe('SAI_MA');
    const v = await vaoPhong({ buoc: 'vao', ma_phong: ca[1].ma, hoc_sinh: ca[1].hs[1].id, ma_ca_nhan: PIN[1], may: crypto.randomUUID() });
    await gv[1].c.rpc('ket_thuc_ca', { p_ca: ca[1].id });
    expect((await anon.rpc('luu_bai', { p_ve: v.du.ve, p_rev: 1, p_doi: {}, p_su_viec: [] })).error?.message).toBe('CA_DONG');
  });

  it('phản hồi phía học sinh không lọt mã HS, mã cá nhân, đáp án', async () => {
    phanHoi.push(JSON.stringify((await vaoPhong({ buoc: 'ds', ma_phong: ca[0].ma })).du));
    for (const p of phanHoi) {
      for (const c of ca) for (const h of c.hs) expect(p).not.toContain(h.ma_hs);
      for (const pin of PIN) expect(p).not.toContain(`"${pin}"`);
      expect(p).not.toMatch(/ma_ca_nhan|"dung"|"dap_an"|ban_dap_an|friendly/);
    }
  });
});
