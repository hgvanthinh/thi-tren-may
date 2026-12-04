// ARCHITECTURE 10.4 mục 1–2: RLS mọi bảng, anon không đọc được gì, giáo viên A không đụng được dữ liệu B.
import { describe, it, expect, beforeAll } from 'vitest';
import { chuanBi, GV_A, GV_B, vao, PHONG_A, maLoi } from './chuan-bi';
import type { CsdlThu } from './nen-supabase';

const BANG = ['teachers', 'classes', 'students', 'exams', 'exam_snapshots', 'sessions', 'attempts', 'attempt_events', 'attempt_events_mac_dinh', 'accepted_answers'];

let csdl: CsdlThu;
let ctx: Awaited<ReturnType<typeof chuanBi>>;
beforeAll(async () => {
  ctx = await chuanBi();
  csdl = ctx.csdl;
  await vao(csdl, PHONG_A, ctx.a.hs[0].id, '1111');
});

describe('RLS và quyền', () => {
  it('kiem_bao_mat() không báo vi phạm nào', async () => {
    expect(await csdl.goi('service_role', 'kiem_bao_mat', [])).toEqual([]);
  });

  it('kiem_bao_mat() bắt được bảng quên bật RLS và quyền lỡ cấp cho anon', async () => {
    await csdl.db.exec(`create table public._quen_rls (x int); grant select on public.students to anon;`);
    const loi = await csdl.goi<string[]>('service_role', 'kiem_bao_mat', []);
    await csdl.db.exec(`drop table public._quen_rls; revoke select on public.students from anon;`);
    expect(loi.join('\n')).toContain('bang_chua_bat_rls: public._quen_rls');
    expect(loi.join('\n')).toContain('anon_co_quyen_bang: public.students');
  });

  it.each(BANG)('anon không đọc được bảng %s', async (bang) => {
    expect(await maLoi(csdl.chay('anon', `select * from public.${bang}`))).toMatch(/permission denied/);
  });

  it('anon không đọc được bảng bí mật ký vé', async () => {
    expect(await maLoi(csdl.chay('anon', 'select * from private.bi_mat'))).toMatch(/permission denied/);
    expect(await maLoi(csdl.chay('authenticated', 'select * from private.bi_mat', [], GV_A))).toMatch(/permission denied/);
  });

  it('anon và giáo viên không gọi được hàm nội bộ', async () => {
    for (const vai of ['anon', 'authenticated'] as const) {
      expect(await maLoi(csdl.goi(vai, 'ds_ten_phong', [PHONG_A], GV_A))).toMatch(/permission denied/);
      expect(await maLoi(csdl.goi(vai, 'vao_phong_noi_bo', [PHONG_A, ctx.a.hs[1].id, '2222', '33333333-3333-4333-8333-333333333333'], GV_A))).toMatch(/permission denied/);
      expect(await maLoi(csdl.goi(vai, 'lay_me_cham', [null, 10], GV_A))).toMatch(/permission denied/);
    }
  });

  it('giáo viên A chỉ thấy dữ liệu của mình ở mọi bảng', async () => {
    for (const bang of BANG.filter((b) => b !== 'attempt_events_mac_dinh')) {
      const cot = bang === 'teachers' ? 'id' : 'teacher_id';
      const dong = await csdl.chay<{ ai: string }>('authenticated', `select ${cot} as ai from public.${bang}`, [], GV_A);
      expect(dong.every((d) => d.ai === GV_A), bang).toBe(true);
    }
    const bai = await csdl.chay('authenticated', 'select id from public.attempts', [], GV_A);
    expect(bai.length).toBe(1);
  });

  it('giáo viên A không sửa/xoá được lớp, học sinh, đề của B', async () => {
    const sua = await csdl.chay('authenticated', `update public.classes set ten = 'hack' where id = $1 returning id`, [ctx.b.lop], GV_A);
    expect(sua).toEqual([]);
    const xoa = await csdl.chay('authenticated', `delete from public.students where class_id = $1 returning id`, [ctx.b.lop], GV_A);
    expect(xoa).toEqual([]);
    const de = await csdl.chay('authenticated', `update public.exams set ten = 'hack' where id = $1 returning id`, [ctx.b.de], GV_A);
    expect(de).toEqual([]);
  });

  it('giáo viên A không cài được học sinh vào lớp của B', async () => {
    const loi = await maLoi(csdl.chay('authenticated',
      `insert into public.students (class_id, teacher_id, ma_hs, ho_ten, ma_ca_nhan) values ($1, $2, 'X', 'Giả Mạo', '0000')`, [ctx.b.lop, GV_A], GV_A));
    expect(loi).toMatch(/row-level security/);
  });

  it('giáo viên không ghi thẳng được bài làm, ca, đề đóng băng (kể cả của mình)', async () => {
    expect(await maLoi(csdl.chay('authenticated', `update public.attempts set diem = 10`, [], GV_A))).toMatch(/permission denied/);
    expect(await maLoi(csdl.chay('authenticated', `update public.sessions set trang_thai = 'mo'`, [], GV_A))).toMatch(/permission denied/);
    expect(await maLoi(csdl.chay('authenticated', `delete from public.exam_snapshots`, [], GV_A))).toMatch(/permission denied/);
  });

  it('đề đóng băng không sửa được kể cả bằng quyền máy chủ', async () => {
    expect(await maLoi(csdl.chay('service_role', `update public.exam_snapshots set ma_bam = ma_bam`))).toContain('DE_DONG_BANG');
  });

  it('giáo viên A gọi hàm theo dõi/mở khoá/kết thúc/thêm đáp án trên ca của B bị từ chối', async () => {
    const [baiB] = await csdl.chay<{ id: string }>('service_role', `insert into public.attempts (session_id, student_id, teacher_id) values ($1, $2, $3) returning id`, [ctx.b.ca, ctx.b.hs[0].id, GV_B]);
    expect(await maLoi(csdl.goi('authenticated', 'tom_tat_ca', [ctx.b.ca], GV_A))).toBe('KHONG_CO');
    expect(await maLoi(csdl.goi('authenticated', 'mo_khoa', [baiB.id, false], GV_A))).toBe('KHONG_CO');
    expect(await maLoi(csdl.goi('authenticated', 'ket_thuc_ca', [ctx.b.ca], GV_A))).toBe('KHONG_CO');
    expect(await maLoi(csdl.goi('authenticated', 'them_dap_an', [ctx.b.ca, 'q6', 'x'], GV_A))).toBe('KHONG_CO');
  });
});
