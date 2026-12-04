// Kết nối Supabase phía trình duyệt: chỉ địa chỉ + khoá anon (ARCHITECTURE 10.3). Không bao giờ dùng service_role ở đây.
import { createClient } from '@supabase/supabase-js';
import { LoiApp } from './loi';

const URL_SB = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KHOA_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const daCauHinh = Boolean(URL_SB && KHOA_ANON);

const DIA_CHI = URL_SB || 'http://chua-cau-hinh.invalid';
const KHOA = KHOA_ANON || 'chua-cau-hinh';

/** Phía giáo viên: giữ phiên đăng nhập. */
export const supabase = createClient(DIA_CHI, KHOA, { auth: { persistSession: true, autoRefreshToken: true } });

/** Phía học sinh: luôn là anon, không đọc phiên giáo viên lỡ đăng nhập cùng trình duyệt. */
export const supabaseHocSinh = createClient(DIA_CHI, KHOA, {
  auth: { persistSession: false, autoRefreshToken: false, storageKey: 'tm-hs-khong-dung' },
});

type Phia = 'gv' | 'hs';

/** Gọi hàm edge; lỗi trả về dạng {loi: MA} được đổi thành LoiApp(MA). Lỗi mạng → LoiApp('MAT_MANG'). */
export async function goiHamEdge<T>(ten: string, than: unknown, phia: Phia = 'gv'): Promise<T> {
  let res: Response;
  try {
    const { data: phien } = phia === 'gv' ? await supabase.auth.getSession() : { data: { session: null } };
    res = await fetch(`${URL_SB}/functions/v1/${ten}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: KHOA_ANON ?? '',
        Authorization: `Bearer ${phien.session?.access_token ?? KHOA_ANON ?? ''}`,
      },
      body: JSON.stringify(than),
    });
  } catch {
    throw new LoiApp('MAT_MANG');
  }
  let du: Record<string, unknown> = {};
  try {
    du = await res.json();
  } catch {
    // giữ rỗng
  }
  if (!res.ok || du.loi) throw new LoiApp(String(du.loi ?? (res.status >= 500 ? 'LOI_MAY_CHU' : 'DU_LIEU_SAI')), du);
  return du as T;
}

/** Gọi RPC; lỗi Postgres (raise exception 'MA') thành LoiApp('MA'), lỗi mạng thành LoiApp('MAT_MANG'). */
export async function goiRpc<T>(ten: string, thamSo: Record<string, unknown>, phia: Phia = 'gv'): Promise<T> {
  let kq;
  try {
    kq = await (phia === 'gv' ? supabase : supabaseHocSinh).rpc(ten, thamSo);
  } catch {
    throw new LoiApp('MAT_MANG');
  }
  if (kq.error) {
    const ma = /^[A-Z_]+$/.test(kq.error.message) ? kq.error.message : kq.status === 0 || !kq.status ? 'MAT_MANG' : 'LOI_MAY_CHU';
    throw new LoiApp(ma);
  }
  return kq.data as T;
}
