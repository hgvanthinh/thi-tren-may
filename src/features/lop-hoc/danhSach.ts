// Đọc danh sách học sinh dán vào (mỗi dòng một họ tên), đánh số báo danh theo tiền tố và sinh mã cá nhân 4 số (giữ đúng khuôn dữ liệu, không còn dùng để vào thi). Chỉ 2 trường + lớp (constitution IV).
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

/** Số báo danh = tiền tố 2–4 chữ/số in hoa + 3 chữ số (HS001), đánh theo thứ tự dòng dán vào. */
export const TIEN_TO_MAC_DINH = 'HS';
export const laTienTo = (s: string) => /^[A-Z0-9]{2,4}$/.test(s);
/** Ô tiền tố chỉ nhận chữ không dấu và số, tự viết hoa. */
export const chuanTienTo = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
export const sbd = (tienTo: string, so: number) => tienTo + String(so).padStart(3, '0');
const LA_SBD = /^([A-Z0-9]{2,4})(\d{3})$/;
/** Ô "SBD bắt đầu" chỉ nhận số, tối đa 3 chữ số (001–999). */
export const chuanSoDau = (s: string) => s.replace(/\D/g, '').slice(0, 3);
/** Lỗi của ô "SBD bắt đầu" với lớp `n` em: trống, bằng 0, hoặc số cuối vượt 999 (SBD luôn đúng 3 chữ số). */
export function loiSoDau(soDau: string, n: number): string | undefined {
  const so = Number(soDau);
  if (!soDau || so < 1) return 'Nhập số từ 001';
  if (so + Math.max(n, 1) - 1 > 999) return `Số cuối vượt 999, bắt đầu tối đa ${String(1000 - Math.max(n, 1)).padStart(3, '0')}`;
}

/** Số báo danh (SBD) lưu ở trường `ma_hs`; chỉ cần duy nhất trong lớp, vì link ca thi đã xác định lớp.
 *  Mỗi dòng là một học sinh; SBD tự đánh tiền tố + 001, 002… theo thứ tự (hoặc bắt đầu từ `soDau`) (giáo viên sửa tay được, xem apSbd).
 *  Bỏ dòng tiêu đề và mọi ô có chữ số (STT, mã HS, ngày sinh); các ô còn lại ghép thành họ tên (cột "Họ đệm", "Tên" tách riêng vẫn được).
 *  Cột cách nhau bằng Tab (dán từ Excel), dấu chấm phẩy hoặc dấu phẩy. */
export function docDanhSach(chu: string, tienTo: string = TIEN_TO_MAC_DINH, soDau = 1): KetQuaDoc {
  const ten: string[] = [];
  const loi: KetQuaDoc['loi'] = [];
  chu.split(/\r?\n/).forEach((dong, i) => {
    if (!dong.trim()) return;
    const cot = dong.split(/\t|;|,/).map((c) => c.trim());
    if (cot.some(laTieuDe)) return;
    const ho_ten = cot.filter((c) => !/\d/.test(c)).join(' ').replace(/\s+/g, ' ').trim();
    if (!ho_ten) return loi.push({ dong: i + 1, lyDo: 'Thiếu họ tên' });
    if (ho_ten.length > 100) return loi.push({ dong: i + 1, lyDo: 'Họ tên quá dài' });
    ten.push(ho_ten);
  });
  return { hocSinh: ten.map((ho_ten, i) => ({ ma_hs: sbd(tienTo, soDau + i), ho_ten })), loi };
}

/** SBD sửa tay: như ô nhập của học sinh (chữ không dấu và số, in hoa, tối đa 30). */
export const chuanSbd = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 30);

/**
 * Lấy họ tên và SBD từ bảng Excel (file mẫu, hoặc danh sách có dòng tiêu đề): tìm dòng có ô "Họ và tên" (hoặc "Họ đệm" + "Tên") trong 20 dòng đầu,
 * cột SBD nếu có ("Số báo danh", "SBD", "Mã HS"). Dòng không có họ tên bị bỏ. SBD trống: để '' (tự đánh theo tiền tố).
 * SBD chỉ 1–2 chữ số (Excel tự bỏ số 0 đầu khi gõ 001) thì thêm số 0 cho đủ 3.
 */
export function tuBangExcel(bang: string[][]): { ten: string[]; sbd: string[] } | { loi: string } {
  const gon = (s = '') => s.replace(/\s+/g, ' ').trim();
  const thuong = (s = '') => gon(s).toLowerCase();
  const iTd = bang.slice(0, 20).findIndex((d) => d.some((c) => /^(họ và tên|họ tên|họ và tên học sinh|tên)$/.test(thuong(c))));
  if (iTd < 0) return { loi: 'Không thấy cột "Họ và tên". Tải file mẫu, điền rồi chọn lại.' };
  const td = bang[iTd].map((c) => thuong(c));
  const cHoTen = td.findIndex((c) => /^(họ và tên|họ tên|họ và tên học sinh)$/.test(c));
  const cHoDem = td.findIndex((c) => /^(họ đệm|họ và đệm|họ)$/.test(c));
  const cTen = td.indexOf('tên');
  const cSbd = td.findIndex((c) => /^(số báo danh|sbd|mã hs|mã học sinh)$/.test(c));
  const ten: string[] = [];
  const sbd: string[] = [];
  for (const d of bang.slice(iTd + 1)) {
    const hoTen = gon(cHoTen >= 0 ? d[cHoTen] : [cHoDem >= 0 ? d[cHoDem] : '', d[cTen]].join(' '));
    if (!hoTen) continue;
    const s = cSbd >= 0 ? chuanSbd(d[cSbd] ?? '') : '';
    ten.push(hoTen);
    sbd.push(/^\d{1,2}$/.test(s) ? s.padStart(3, '0') : s);
  }
  return ten.length ? { ten, sbd } : { loi: 'File không có học sinh nào dưới dòng tiêu đề "Họ và tên".' };
}

/** Áp các SBD sửa tay (theo vị trí trong danh sách) lên SBD tự đánh. */
export function apSbd(ds: HocSinhMoi[], sua: Record<number, string>): HocSinhMoi[] {
  return ds.map((h, i) => (i in sua ? { ...h, ma_hs: sua[i] } : h));
}

/** Danh sách dán vừa đổi: SBD sửa tay đi theo đúng em. Cùng số dòng (đang gõ sửa tên) thì giữ theo vị trí, khác thì tìm theo họ tên. */
export function chuyenSbdSua(cu: HocSinhMoi[], moi: HocSinhMoi[], sua: Record<number, string>): Record<number, string> {
  if (cu.length === moi.length && cu.filter((h, i) => h.ho_ten !== moi[i].ho_ten).length <= 1) return sua;
  const dung = new Set<number>();
  const kq: Record<number, string> = {};
  cu.forEach((h, i) => {
    if (!(i in sua)) return;
    const thu = cu.slice(0, i).filter((x) => x.ho_ten === h.ho_ten).length; // em thứ mấy trong số trùng họ tên
    const j = moi.flatMap((x, k) => (x.ho_ten === h.ho_ten ? [k] : []))[thu];
    if (j !== undefined && !dung.has(j)) {
      dung.add(j);
      kq[j] = sua[i];
    }
  });
  return kq;
}

/** Vị trí các em có SBD trống hoặc trùng với em khác trong lớp. */
export function viTriSbdLoi(ds: HocSinhMoi[]): Set<number> {
  const dem = new Map<string, number>();
  for (const h of ds) dem.set(h.ma_hs, (dem.get(h.ma_hs) ?? 0) + 1);
  return new Set(ds.flatMap((h, i) => (!h.ma_hs || (dem.get(h.ma_hs) ?? 0) > 1 ? [i] : [])));
}

/** Tiền tố chung của cả lớp; lớp cũ (SBD 01, 02… hoặc SBD tự dán) thì không có. */
export function tienToCua(dsMa: string[]): string | undefined {
  const tt = new Set(dsMa.map((m) => LA_SBD.exec(m)?.[1]));
  const [mot] = tt;
  return tt.size === 1 && mot ? mot : undefined;
}

/** Đổi tiền tố, giữ số thứ tự. Lớp cũ chưa đúng dạng (hoặc trùng số) thì đánh lại 001, 002… theo SBD cũ. */
export function doiTienTo<T extends { id: string; maHs: string }>(ds: T[], tienTo: string): { id: string; maHs: string }[] {
  const so = ds.map((h) => LA_SBD.exec(h.maHs)?.[2]);
  if (so.every(Boolean) && new Set(so).size === so.length) return ds.map((h, i) => ({ id: h.id, maHs: tienTo + so[i] }));
  const theoMa = [...ds].sort((a, b) => a.maHs.localeCompare(b.maHs, 'vi', { numeric: true }));
  return theoMa.map((h, i) => ({ id: h.id, maHs: sbd(tienTo, i + 1) }));
}

/** SBD cho n em thêm vào lớp, nối tiếp số lớn nhất đang có, không trùng SBD nào trong lớp.
 *  Có tiền tố: tiền tố + số tiếp theo (HS031). Lớp cũ chưa có tiền tố (SBD 01, 02…): số tiếp theo, giữ độ dài. */
export function sbdTiep(dsMa: string[], tienTo: string | undefined, n: number): string[] {
  const co = new Set(dsMa);
  let so: number[];
  let viet: (s: number) => string;
  if (tienTo) {
    so = dsMa.flatMap((m) => {
      const k = LA_SBD.exec(m);
      return k && k[1] === tienTo ? [Number(k[2])] : [];
    });
    viet = (s) => sbd(tienTo, s);
  } else {
    const chuSo = dsMa.filter((m) => /^\d{1,6}$/.test(m));
    const rong = Math.max(2, ...chuSo.map((m) => m.length));
    so = chuSo.map(Number);
    viet = (s) => String(s).padStart(rong, '0');
  }
  const kq: string[] = [];
  for (let s = Math.max(0, ...so) + 1; kq.length < n; s++) {
    const m = viet(s);
    if (!co.has(m)) kq.push(m);
  }
  return kq;
}

export const chuanHoTen = (s: string) => s.replace(/\s+/g, ' ').trim();
const hoTenDung = (s: string) => s.length >= 1 && s.length <= 100;

/** Những gì giáo viên đổi trong hộp Sửa lớp. `tienTo`: tiền tố hợp lệ (đổi hoặc giữ), lớp cũ giữ SBD cũ thì để trống. */
export interface SuaDanhSach {
  /** Họ tên sửa tay, theo id học sinh. */
  tenMoi: Record<string, string>;
  xoa: Set<string>;
  /** Họ tên các em thêm mới, theo thứ tự hàng. */
  them: string[];
  tienTo: string | undefined;
  doiSbd: boolean;
}
export interface KetQuaSua {
  capNhat: { id: string; maHs?: string; hoTen?: string }[];
  xoa: string[];
  them: HocSinhMoi[];
  soHs: number;
  /** Id các em (hoặc "moi-<vị trí>" với em thêm mới) có họ tên trống hoặc quá dài. */
  tenLoi: Set<string>;
  coThayDoi: boolean;
}

/** Gộp các thay đổi danh sách thành phần cần ghi: đổi tiền tố chỉ áp cho em còn lại; em mới nhận SBD nối tiếp. */
export function suaDanhSach<T extends { id: string; maHs: string; hoTen: string }>(ds: T[], s: SuaDanhSach): KetQuaSua {
  const con = ds.filter((h) => !s.xoa.has(h.id));
  const maMoi = new Map(s.doiSbd && s.tienTo ? doiTienTo(con, s.tienTo).map((x) => [x.id, x.maHs]) : []);
  const tenLoi = new Set<string>();
  const capNhat = con.flatMap((h) => {
    const x: KetQuaSua['capNhat'][number] = { id: h.id };
    const ten = h.id in s.tenMoi ? chuanHoTen(s.tenMoi[h.id]) : h.hoTen;
    if (!hoTenDung(ten)) tenLoi.add(h.id);
    if (ten !== h.hoTen) x.hoTen = ten;
    const ma = maMoi.get(h.id);
    if (ma && ma !== h.maHs) x.maHs = ma;
    return x.hoTen !== undefined || x.maHs !== undefined ? [x] : [];
  });
  const maCon = con.map((h) => maMoi.get(h.id) ?? h.maHs);
  const sbdMoi = sbdTiep(maCon, s.tienTo, s.them.length);
  const them = s.them.map((t, i) => {
    const ho_ten = chuanHoTen(t);
    if (!hoTenDung(ho_ten)) tenLoi.add(`moi-${i}`);
    return { ma_hs: sbdMoi[i], ho_ten };
  });
  const xoa = ds.filter((h) => s.xoa.has(h.id)).map((h) => h.id);
  return { capNhat, xoa, them, soHs: con.length + them.length, tenLoi, coThayDoi: capNhat.length + xoa.length + them.length > 0 };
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
