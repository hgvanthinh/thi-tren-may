// Đăng nhập giáo viên, gom một chỗ để sau thêm Google rồi đổi sang Firebase Auth của GVĐM (FR-010).
// Vòng thử: nút "tài khoản demo" = đăng nhập ẩn danh của Supabase, chỉ bật khi VITE_CHO_DEMO=1.
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../dung-chung/supabase';
import { LoiApp } from '../../dung-chung/loi';

export const choDemo = import.meta.env.VITE_CHO_DEMO === '1';

export interface GiaoVien {
  id: string;
  ten: string;
  laDemo: boolean;
}

const doiSang = (u: User | null | undefined): GiaoVien | null =>
  u ? { id: u.id, ten: u.is_anonymous ? 'Giáo viên demo' : (u.email ?? 'Giáo viên'), laDemo: !!u.is_anonymous } : null;

export async function vaoDemo(): Promise<void> {
  if (!choDemo) throw new LoiApp('DU_LIEU_SAI');
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) throw new LoiApp('LOI_MAY_CHU');
  const { error: loi } = await supabase.from('teachers').upsert({ id: data.user.id, ten: 'Giáo viên demo' }, { onConflict: 'id', ignoreDuplicates: true });
  if (loi) throw new LoiApp('LOI_MAY_CHU');
}

export async function dangXuat(): Promise<void> {
  await supabase.auth.signOut();
}

/** Giáo viên đang đăng nhập; `undefined` khi đang kiểm phiên. */
export function useGiaoVien(): GiaoVien | null | undefined {
  const [gv, setGv] = useState<GiaoVien | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setGv(doiSang(data.session?.user)));
    const { data } = supabase.auth.onAuthStateChange((_s, phien) => setGv(doiSang(phien?.user)));
    return () => data.subscription.unsubscribe();
  }, []);
  return gv;
}
