// Đọc danh sách học sinh dán vào (SBD ⇥ Họ tên, hoặc chỉ Họ tên) và sinh mã cá nhân 4 số (giữ đúng khuôn dữ liệu, không còn dùng để vào thi). Chỉ 2 trường + lớp (constitution IV).
export interface HocSinhMoi {
  ma_hs: string;
  ho_ten: string;
}

export interface KetQuaDoc {
  hocSinh: HocSinhMoi[];
  loi: { dong: number; lyDo: string }[];
}

/** Ô tiêu đề cột (so cả ô, không so đầu chữ: tên "Hoàng", "Mai" không bị nhận nhầm). */
const laTieuDe = (c: string) => /^(stt|mã|mã hs|sbd|số báo danh|họ tên|họ và tên|họ và tên học sinh|tên)$/i.test(c.trim());

/** Số báo danh (SBD) lưu ở trường `ma_hs`; chỉ cần duy nhất trong lớp, vì link ca thi đã xác định lớp.
 *  Mỗi dòng là "SBD ⇥ Họ tên" hoặc chỉ "Họ tên" (SBD tự đánh 01, 02, … bỏ qua số đã dùng).
 *  Bỏ dòng tiêu đề và cột STT (khi có từ 3 cột); cột cách nhau bằng Tab (dán từ Excel), dấu chấm phẩy hoặc dấu phẩy. */
export function docDanhSach(chu: string): KetQuaDoc {
  const co: { ma?: string; ho_ten: string }[] = [];
  const loi: KetQuaDoc['loi'] = [];
  const daCo = new Set<string>();
  chu.split(/\r?\n/).forEach((dong, i) => {
    if (!dong.trim()) return;
    let cot = dong.split(/\t|;|,/).map((c) => c.trim());
    if (laTieuDe(cot[0]) || laTieuDe(cot[1] ?? '')) return;
    if (cot.length >= 3 && /^\d{1,3}$/.test(cot[0])) cot = cot.slice(1);
    const [dau = '', ...ten] = cot;
    const ma = ten.length ? dau.toUpperCase() : undefined;
    const ho_ten = (ten.length ? ten.join(' ') : dau).replace(/\s+/g, ' ').trim();
    if (!ho_ten || (ten.length && !ma)) return loi.push({ dong: i + 1, lyDo: 'Thiếu số báo danh hoặc họ tên' });
    if ((ma?.length ?? 0) > 30 || ho_ten.length > 100) return loi.push({ dong: i + 1, lyDo: 'Quá dài' });
    if (ma) {
      if (!/^[A-Za-z0-9]+$/.test(ma)) return loi.push({ dong: i + 1, lyDo: `Số báo danh ${ma} chỉ gồm chữ và số` });
      if (daCo.has(ma)) return loi.push({ dong: i + 1, lyDo: `Trùng số báo danh ${ma}` });
      daCo.add(ma);
    }
    co.push({ ma, ho_ten });
  });
  const rong = Math.max(2, String(co.length).length);
  let so = 0;
  const hocSinh = co.map((h): HocSinhMoi => {
    if (h.ma) return { ma_hs: h.ma, ho_ten: h.ho_ten };
    let ma: string;
    do ma = String(++so).padStart(rong, '0');
    while (daCo.has(ma));
    daCo.add(ma);
    return { ma_hs: ma, ho_ten: h.ho_ten };
  });
  return { hocSinh, loi };
}

/** n mã cá nhân 4 số khác nhau trong lớp, không có mã dễ đoán (0000, 1234, 4 số giống nhau). */
export function sinhMaCaNhan(n: number, ngauNhien: () => number = defaultRandom): string[] {
  if (n > 9000) throw new Error('Lớp quá đông');
  const de = new Set(['1234', '4321', '0123', '9876']);
  const kq = new Set<string>();
  while (kq.size < n) {
    const ma = String(Math.floor(ngauNhien() * 10000)).padStart(4, '0');
    if (/^(\d)\1{3}$/.test(ma) || de.has(ma)) continue;
    kq.add(ma);
  }
  return [...kq];
}

function defaultRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
}
