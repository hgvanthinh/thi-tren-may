// Hàm edge giáo viên: đóng băng đề (mã chung may-chu.js), tải bản học sinh lên kho tệp công khai, tạo ca + mã phòng.
// Hợp đồng: specs/001/contracts/ham-giao-vien.md
import { dongBangDe, LoiDe } from '../_shared/may-chu.js';
import { cors, traJson, traLoi, laUuid } from '../_shared/http.ts';
import { giaoVien } from '../_shared/giao-vien.ts';

const BUCKET = 'de-thi';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const xt = await giaoVien(req);
  if (!xt) return traLoi('CHUA_DANG_NHAP');
  const { gv, mayChu, nguoi } = xt;
  let v: Record<string, unknown>;
  try {
    v = await req.json();
  } catch {
    return traLoi('DU_LIEU_SAI');
  }
  const thoiLuong = Number(v.thoi_luong_phut);
  const khoaSau = Number(v.khoa_sau ?? 0);
  const soLanNghe = Number(v.so_lan_nghe ?? 2);
  if (!laUuid(v.de) || !laUuid(v.lop) || !Number.isInteger(thoiLuong) || thoiLuong < 5 || thoiLuong > 240
      || ![0, 3, 5].includes(khoaSau) || !Number.isInteger(soLanNghe) || soLanNghe < 0 || soLanNghe > 5) {
    return traLoi('DU_LIEU_SAI');
  }

  try {
    // Đọc bằng JWT giáo viên: RLS bảo đảm đề và lớp là của người gọi.
    const { data: de } = await gv.from('exams').select('id, ten, noi_dung').eq('id', v.de).maybeSingle();
    const { data: lop } = await gv.from('classes').select('id, ten').eq('id', v.lop).maybeSingle();
    if (!de || !lop) return traLoi('KHONG_CO');

    let dong;
    try {
      dong = await dongBangDe(de.noi_dung);
    } catch (e) {
      if (e instanceof LoiDe) return traLoi('DE_LOI', { cau: e.message.split(':')[1] });
      throw e;
    }

    await mayChu.storage.createBucket(BUCKET, { public: true }); // đã có thì báo lỗi, bỏ qua
    const tep = `${dong.ma_bam}.json`;
    const { error: loiTai } = await mayChu.storage.from(BUCKET).upload(tep, new Blob([JSON.stringify(dong.ban_hs)], { type: 'application/json' }), {
      upsert: true, cacheControl: '31536000', contentType: 'application/json',
    });
    if (loiTai) throw loiTai;
    const deUrl = mayChu.storage.from(BUCKET).getPublicUrl(tep).data.publicUrl;

    const { data: snap, error: loiSnap } = await mayChu.from('exam_snapshots').insert({
      exam_id: de.id, teacher_id: nguoi.id, ban_hs: dong.ban_hs, ban_dap_an: dong.ban_dap_an,
      ds_cau: dong.ds_cau, diem_toi_da: dong.diem_toi_da, ma_bam: dong.ma_bam,
    }).select('id').single();
    if (loiSnap) throw loiSnap;

    const hanNop = new Date(Date.now() + thoiLuong * 60_000).toISOString();
    for (let lan = 0; lan < 8; lan++) {
      const maPhong = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
      const { data: ca, error } = await mayChu.from('sessions').insert({
        teacher_id: nguoi.id, snapshot_id: snap.id, class_id: lop.id, ten: `${de.ten} · ${lop.ten}`,
        ma_phong: maPhong, thoi_luong_phut: thoiLuong, han_nop: hanNop, de_url: deUrl,
        cai_dat: { khoa_sau: khoaSau, cho_xem_diem: v.cho_xem_diem === true, so_lan_nghe: soLanNghe },
      }).select('id, ma_phong, han_nop').single();
      if (!error) return traJson({ ca: ca.id, ma_phong: ca.ma_phong, han_nop: ca.han_nop });
      if (error.code !== '23505') throw error; // trùng mã phòng đang mở thì thử mã khác
    }
    return traLoi('LOI_MAY_CHU');
  } catch (e) {
    console.error('mo-ca', (e as { code?: string; message?: string }).code ?? 'loi');
    return traLoi('LOI_MAY_CHU');
  }
});
