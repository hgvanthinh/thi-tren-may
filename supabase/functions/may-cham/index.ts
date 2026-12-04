// Hàm edge chấm điểm: lấy từng mẻ bài đã nộp của ca, chấm bằng mã chung may-chu.js, ghi điểm.
// Vòng này do trang kết quả của giáo viên gọi; sau thêm lịch chạy mỗi phút (pg_cron).
import { chamBai } from '../_shared/may-chu.js';
import { cors, traJson, traLoi, laUuid } from '../_shared/http.ts';
import { giaoVien } from '../_shared/giao-vien.ts';

const MOI_ME = 200;
const TOI_DA_ME = 25;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const xt = await giaoVien(req);
  if (!xt) return traLoi('CHUA_DANG_NHAP');
  let v: Record<string, unknown>;
  try {
    v = await req.json();
  } catch {
    return traLoi('DU_LIEU_SAI');
  }
  if (!laUuid(v.ca)) return traLoi('DU_LIEU_SAI');

  try {
    const { data: ca } = await xt.gv.from('sessions').select('id').eq('id', v.ca).maybeSingle();
    if (!ca) return traLoi('KHONG_CO');
    let daCham = 0;
    for (let me = 0; me < TOI_DA_ME; me++) {
      const { data, error } = await xt.mayChu.rpc('lay_me_cham', { p_ca: ca.id, p_so: MOI_ME });
      if (error) throw error;
      if (!data.bai.length) break;
      const kq = data.bai.map((b: { id: string; ca: string; bai_lam: Record<string, never>; the: string }) => {
        const da = data.dap_an[b.ca];
        const r = chamBai(b.bai_lam, da.dap_an, da.chap_nhan);
        return { id: b.id, the: b.the, diem: r.diem, diem_toi_da: r.diem_toi_da, chi_tiet: r.chi_tiet };
      });
      const { data: ghi, error: loiGhi } = await xt.mayChu.rpc('ghi_diem', { p_kq: kq });
      if (loiGhi) throw loiGhi;
      daCham += ghi;
    }
    return traJson({ da_cham: daCham });
  } catch (e) {
    console.error('may-cham', (e as { code?: string }).code ?? 'loi');
    return traLoi('LOI_MAY_CHU');
  }
});
