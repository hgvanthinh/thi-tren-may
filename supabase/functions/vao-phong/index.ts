// Hàm edge học sinh: bước "ds" (danh sách tên, bộ nhớ đệm 30 giây) và bước "vao" (kiểm mã cá nhân, cấp vé).
// Không tự truy vấn bảng: chỉ gọi 2 RPC nội bộ bằng khoá service_role. Hợp đồng: specs/001/contracts/vao-phong.md
import { createClient } from 'npm:@supabase/supabase-js@2';
import { cors, traJson, traLoi, laUuid, env } from '../_shared/http.ts';

const mayChu = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const boNho = new Map<string, { het: number; kq: unknown }>();
const GIU_DS_MS = 30_000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return traLoi('DU_LIEU_SAI');
  let vao: Record<string, unknown>;
  try {
    vao = await req.json();
  } catch {
    return traLoi('DU_LIEU_SAI');
  }
  const maPhong = String(vao?.ma_phong ?? '');
  if (!/^[0-9]{6}$/.test(maPhong)) return traLoi('PHONG_KHONG_CO');

  try {
    if (vao.buoc === 'ds') {
      const giu = boNho.get(maPhong);
      if (giu && giu.het > Date.now()) return traJson(giu.kq);
      const { data, error } = await mayChu.rpc('ds_ten_phong', { p_ma_phong: maPhong });
      if (error) throw error;
      if (data?.loi) return traLoi(data.loi);
      if (boNho.size > 2000) boNho.clear();
      boNho.set(maPhong, { het: Date.now() + GIU_DS_MS, kq: data });
      return traJson(data);
    }
    if (vao.buoc === 'vao') {
      const maCaNhan = String(vao.ma_ca_nhan ?? '');
      if (!laUuid(vao.hoc_sinh) || !laUuid(vao.may) || !/^[0-9]{4}$/.test(maCaNhan)) return traLoi('DU_LIEU_SAI');
      const { data, error } = await mayChu.rpc('vao_phong_noi_bo', {
        p_ma_phong: maPhong, p_hoc_sinh: vao.hoc_sinh, p_ma_ca_nhan: maCaNhan, p_may: vao.may,
      });
      if (error) throw error;
      if (data?.loi) {
        boNho.delete(maPhong);
        return traLoi(data.loi, data.con_lai !== undefined ? { con_lai: data.con_lai } : data.bien_nhan ? { bien_nhan: data.bien_nhan } : {});
      }
      boNho.delete(maPhong);
      return traJson(data);
    }
    return traLoi('DU_LIEU_SAI');
  } catch (e) {
    // Nhật ký không ghi họ tên, mã cá nhân, nội dung bài làm (ARCHITECTURE 10.5).
    console.error('vao-phong', (e as { code?: string }).code ?? 'loi');
    return traLoi('LOI_MAY_CHU');
  }
});
