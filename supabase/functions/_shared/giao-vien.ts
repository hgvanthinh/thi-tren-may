// Xác thực giáo viên cho hàm edge: client mang JWT của giáo viên (RLS kiểm chủ sở hữu) + client quyền máy chủ.
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';
import { env } from './http.ts';

export async function giaoVien(req: Request): Promise<{ gv: SupabaseClient; mayChu: SupabaseClient; nguoi: User } | null> {
  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return null;
  const tuyChon = { auth: { persistSession: false, autoRefreshToken: false } };
  const gv = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { ...tuyChon, global: { headers: { Authorization: auth } } });
  const { data, error } = await gv.auth.getUser(auth.slice(7));
  if (error || !data.user) return null;
  const mayChu = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), tuyChon);
  return { gv, mayChu, nguoi: data.user };
}
