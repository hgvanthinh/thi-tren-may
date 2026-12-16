// Phần thuần của trang soạn đề (không dính giao diện): mã câu mới, đổi chỗ, làm sạch và kiểm đề trước khi lưu.
import type { CauGoc, NhomGoc, NoiDungDe, TieuDeDe } from './kho';
import { TEN_DE_TOI_DA } from './tenDe';

export const TIEU_DE_TRONG: TieuDeDe = { truong: '', kyThi: '', mon: '', thoiGian: '', maDe: '' };

/** Số La Mã cho thứ tự phần (1 → I). */
export function soLaMa(n: number): string {
  let kq = '';
  for (const [v, c] of [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as const)
    while (n >= v) {
      kq += c;
      n -= v;
    }
  return kq;
}

/** Mã câu mới q<số>, không trùng mã nào đang có trong đề (mã phải khớp ^[a-z0-9_-]{1,20}$ ở máy chủ). */
export function idCauMoi(nhom: NhomGoc[]): string {
  const dung = new Set(nhom.flatMap((n) => n.cau.map((c) => c.id)));
  let so = Math.max(0, ...[...dung].map((id) => Number(/^q(\d+)$/.exec(id)?.[1] ?? 0)));
  while (dung.has(`q${++so}`));
  return `q${so}`;
}

/** Đổi chỗ phần tử i với láng giềng theo hướng (-1 lên, +1 xuống); ra ngoài mép thì giữ nguyên. */
export function doiCho<T>(ds: T[], i: number, huong: -1 | 1): T[] {
  const j = i + huong;
  if (j < 0 || j >= ds.length) return ds;
  const kq = [...ds];
  [kq[i], kq[j]] = [kq[j], kq[i]];
  return kq;
}

export function tongDiem(nd: NoiDungDe): number {
  return nd.nhom.reduce((t, n) => t + n.cau.reduce((u, c) => u + (Number(c.diem) || 0), 0), 0);
}

/** Cắt khoảng trắng đầu cuối mọi chuỗi, bỏ chuỗi rỗng của ban_ghi (Firestore không nhận undefined). */
export function lamSach<T>(x: T): T {
  if (typeof x === 'string') return x.trim() as T;
  if (Array.isArray(x)) return x.map(lamSach) as T;
  if (x && typeof x === 'object') {
    const kq: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) {
      const s = lamSach(v);
      if (s !== undefined && !(k === 'ban_ghi' && s === '')) kq[k] = s;
    }
    return kq as T;
  }
  return x;
}

/** Các lỗi khiến đề chưa lưu được (tiếng Việt, kèm số câu). `kiemCau` do dạng câu cung cấp (trả null nếu ổn). */
export function kiemDe(ten: string, nd: NoiDungDe, kiemCau: (c: CauGoc) => string | null): string[] {
  const loi: string[] = [];
  const t = ten.trim();
  if (!t || t.length > TEN_DE_TOI_DA) loi.push(`Tên đề cần từ 1 đến ${TEN_DE_TOI_DA} ký tự`);
  let stt = 0;
  nd.nhom.forEach((n, i) => {
    if (n.cau.length === 0) loi.push(`Phần ${i + 1} chưa có câu nào (thêm câu hoặc xoá phần)`);
    const nl = n.ngu_lieu;
    if (nl?.loai === 'passage' && !nl.text?.trim()) loi.push(`Phần ${i + 1}: đoạn đọc để trống`);
    if (nl?.loai === 'audio') {
      let ok: boolean;
      try {
        ok = /^https?:$/.test(new URL(nl.url?.trim() ?? '').protocol);
      } catch {
        ok = false;
      }
      if (!ok) loi.push(`Phần ${i + 1}: link bài nghe chưa đúng (bắt đầu bằng https://)`);
    }
    for (const c of n.cau) {
      stt++;
      const l = kiemCau(c);
      if (l) loi.push(`Câu ${stt}: ${l}`);
      if (!(c.diem > 0 && c.diem <= 100)) loi.push(`Câu ${stt}: điểm phải lớn hơn 0 và không quá 100`);
    }
  });
  if (stt === 0) loi.push('Đề chưa có câu nào');
  return loi;
}
