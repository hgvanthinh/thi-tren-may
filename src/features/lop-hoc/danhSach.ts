// Đọc danh sách học sinh dán vào (mỗi dòng: Mã HS ⇥ Họ tên) và sinh mã cá nhân 4 số. Chỉ 2 trường + lớp (constitution IV).
export interface HocSinhMoi {
  ma_hs: string;
  ho_ten: string;
}

export interface KetQuaDoc {
  hocSinh: HocSinhMoi[];
  loi: { dong: number; lyDo: string }[];
}

/** Bỏ dòng tiêu đề và cột STT nếu có; cột cách nhau bằng Tab (dán từ Excel), dấu chấm phẩy hoặc dấu phẩy. */
export function docDanhSach(chu: string): KetQuaDoc {
  const hocSinh: HocSinhMoi[] = [];
  const loi: KetQuaDoc['loi'] = [];
  const daCo = new Set<string>();
  chu.split(/\r?\n/).forEach((dong, i) => {
    if (!dong.trim()) return;
    let cot = dong.split(/\t|;|,/).map((c) => c.trim());
    if (/^(stt|mã|ma)\b/i.test(cot[0]) || /^mã\s*hs$/i.test(cot[1] ?? '')) return;
    if (cot.length >= 3 && /^\d{1,3}$/.test(cot[0])) cot = cot.slice(1);
    const [ma_hs = '', ...ten] = cot;
    const ho_ten = ten.join(' ').replace(/\s+/g, ' ').trim();
    if (!ma_hs || !ho_ten) return loi.push({ dong: i + 1, lyDo: 'Thiếu mã HS hoặc họ tên' });
    if (ma_hs.length > 30 || ho_ten.length > 100) return loi.push({ dong: i + 1, lyDo: 'Quá dài' });
    if (daCo.has(ma_hs)) return loi.push({ dong: i + 1, lyDo: `Trùng mã HS ${ma_hs}` });
    daCo.add(ma_hs);
    hocSinh.push({ ma_hs, ho_ten });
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
