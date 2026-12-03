// Postgres chạy trong Node (PGlite) giả lập phần nền của Supabase: các vai anon/authenticated/service_role,
// auth.jwt(), quyền mặc định "cấp hết" như Supabase (để chứng minh migration tự thu hồi), rồi nạp mọi migration.
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const THU_MUC_MIGRATION = join(import.meta.dirname, '../../supabase/migrations');

const NEN = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema extensions;
create schema auth;
grant usage on schema public, auth, extensions to anon, authenticated, service_role;
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant execute on all functions in schema auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

export type Vai = 'anon' | 'authenticated' | 'service_role';

export interface CsdlThu {
  db: PGlite;
  /** Chạy một câu lệnh dưới một vai (sub = giáo viên khi là authenticated). Trả các dòng. */
  chay<T = Record<string, unknown>>(vai: Vai, sql: string, thamSo?: unknown[], sub?: string): Promise<T[]>;
  /** Gọi hàm trả jsonb, ném lỗi Postgres nếu có. */
  goi<T = unknown>(vai: Vai, ham: string, thamSo: unknown[], sub?: string): Promise<T>;
}

export async function taoCsdl(): Promise<CsdlThu> {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(NEN);
  for (const tep of readdirSync(THU_MUC_MIGRATION).filter((t) => t.endsWith('.sql')).sort()) {
    try {
      await db.exec(readFileSync(join(THU_MUC_MIGRATION, tep), 'utf8'));
    } catch (e) {
      throw new Error(`Migration ${tep} lỗi: ${(e as Error).message}`, { cause: e });
    }
  }
  const chay = async <T,>(vai: Vai, sql: string, thamSo: unknown[] = [], sub?: string): Promise<T[]> => {
    const claims = JSON.stringify(sub ? { sub, role: vai } : { role: vai });
    return db.transaction(async (tx: Transaction) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [claims]);
      await tx.exec(`set local role ${vai}`);
      const kq = await tx.query<T>(sql, thamSo);
      return kq.rows;
    });
  };
  const goi = async <T,>(vai: Vai, ham: string, thamSo: unknown[], sub?: string): Promise<T> => {
    const dau = thamSo.map((_, i) => `$${i + 1}`).join(', ');
    const [dong] = await chay<{ kq: T }>(vai, `select public.${ham}(${dau}) as kq`, thamSo, sub);
    return dong.kq;
  };
  return { db, chay, goi };
}

/** Dữ liệu thử: 2 giáo viên A/B, mỗi người 1 lớp 3 học sinh tên giả, 1 đề mẫu đã đóng băng, 1 ca đang mở. */
export async function gieoDuLieu(csdl: CsdlThu, gv: string, maPhong: string, banDongBang: {
  ban_hs: unknown; ban_dap_an: unknown; ds_cau: unknown; diem_toi_da: number; ma_bam: string;
}, khoaSau = 3) {
  const [lop] = await csdl.chay<{ id: string }>('service_role', `
    with t as (insert into public.teachers (id, ten) values ($1, 'Giáo viên thử ' || $1) returning id)
    insert into public.classes (teacher_id, ten, nam_hoc) select id, '8A', '2026-2027' from t returning id`, [gv]);
  const hs = await csdl.chay<{ id: string; ma_hs: string; ma_ca_nhan: string; ho_ten: string }>('service_role', `
    insert into public.students (class_id, teacher_id, ma_hs, ho_ten, ma_ca_nhan) values
      ($1, $2, $2 || '-HS01', 'Nguyễn Văn Thử', '1111'),
      ($1, $2, $2 || '-HS02', 'Trần Thị Mẫu', '2222'),
      ($1, $2, $2 || '-HS03', 'Lò Văn Giả', '3333')
    returning id, ma_hs, ma_ca_nhan, ho_ten`, [lop.id, gv]);
  const [de] = await csdl.chay<{ id: string }>('service_role',
    `insert into public.exams (teacher_id, ten, noi_dung) values ($1, 'Đề thử', '{}') returning id`, [gv]);
  const [snap] = await csdl.chay<{ id: string }>('service_role', `
    insert into public.exam_snapshots (exam_id, teacher_id, ban_hs, ban_dap_an, ds_cau, diem_toi_da, ma_bam)
    values ($1, $2, $3, $4, $5, $6, $7) returning id`,
  [de.id, gv, banDongBang.ban_hs, banDongBang.ban_dap_an, banDongBang.ds_cau, banDongBang.diem_toi_da, banDongBang.ma_bam]);
  const [ca] = await csdl.chay<{ id: string }>('service_role', `
    insert into public.sessions (teacher_id, snapshot_id, class_id, ten, ma_phong, thoi_luong_phut, han_nop, cai_dat, de_url)
    values ($1, $2, $3, 'Ca thử', $4, 45, now() + interval '45 minutes', $5, 'https://kho.test/de-thi/' || $6 || '.json')
    returning id`, [gv, snap.id, lop.id, maPhong, { khoa_sau: khoaSau, cho_xem_diem: true, so_lan_nghe: 2 }, banDongBang.ma_bam]);
  return { lop: lop.id, hs, de: de.id, snap: snap.id, ca: ca.id };
}

export const MAY_1 = '11111111-1111-4111-8111-111111111111';
export const MAY_2 = '22222222-2222-4222-8222-222222222222';
