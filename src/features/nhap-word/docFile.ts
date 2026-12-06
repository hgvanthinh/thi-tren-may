import { docDocx } from './docDocx';
import { tachDe, type KetQuaTach } from './tachDe';

/** Đọc một file Word do giáo viên chọn thành đề: tên đề lấy theo tên file. */
export async function docFileWord(f: File): Promise<KetQuaTach & { ten: string }> {
  if (!/\.docx$/i.test(f.name)) throw new Error('Chỉ đọc file .docx (Word: Lưu thành → .docx, không dùng .doc cũ).');
  const { dong, danhSoTuDong } = docDocx(await f.arrayBuffer());
  return { ...tachDe(dong, danhSoTuDong), ten: f.name.replace(/\.docx$/i, '').trim() };
}
