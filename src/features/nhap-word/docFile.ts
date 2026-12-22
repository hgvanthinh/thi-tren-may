import { docDocx, type AnhWord } from './docDocx';
import { tachDe, type KetQuaTach } from './tachDe';
import type { NoiDungDe } from '../kho-de';

const THE_TAM = /<img src="(anh:\d+)"[^<>]*>/g;

/** Đọc một file Word do giáo viên chọn thành đề: tên đề lấy theo tên file. `anh`: các hình được dùng trong đề, chưa tải lên. */
export async function docFileWord(f: File): Promise<KetQuaTach & { ten: string; anh: AnhWord[] }> {
  if (!/\.docx$/i.test(f.name)) throw new Error('Chỉ đọc file .docx (Word: Lưu thành → .docx, không dùng .doc cũ).');
  const { dong, danhSoTuDong, anh = [] } = docDocx(await f.arrayBuffer());
  const kq = tachDe(dong, danhSoTuDong);
  const dung = new Set([...JSON.stringify(kq.noiDung).matchAll(/src=\\"(anh:\d+)\\"/g)].map((m) => m[1]));
  return { ...kq, ten: f.name.replace(/\.docx$/i, '').trim(), anh: anh.filter((a) => dung.has(a.ma)) };
}

/** Thay địa chỉ tạm `anh:1` bằng địa chỉ đã tải lên; hình không có địa chỉ (tải lỗi) thì bỏ thẻ. */
export function ganAnh(nd: NoiDungDe, diaChi: Map<string, string>): NoiDungDe {
  const doi = (x: unknown): unknown => {
    if (typeof x === 'string') return x.includes('<img') ? x.replace(THE_TAM, (the, ma: string) => (diaChi.has(ma) ? the.replace(ma, diaChi.get(ma)!) : '')) : x;
    if (Array.isArray(x)) return x.map(doi);
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, doi(v)]));
    return x;
  };
  return doi(nd) as NoiDungDe;
}
