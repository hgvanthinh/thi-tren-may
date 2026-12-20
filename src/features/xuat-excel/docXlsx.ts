// Đọc trang tính đầu của tệp .xlsx thành bảng chữ (mỗi ô một chuỗi), để tạo lớp từ Excel. Không dùng thư viện Excel, không cần DOM.
import { unzipSync } from 'fflate';

const TOI_DA_FILE = 5 * 1024 * 1024;
const TOI_DA_XML = 30 * 1024 * 1024;
const TOI_DA_DONG = 5000;
const LOI = 'Không mở được file. Chỉ đọc file Excel .xlsx (Excel: Lưu thành → .xlsx, không dùng .xls cũ).';

const THUC_THE: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const giaiMa = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const n = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return THUC_THE[g.toLowerCase()] ?? m;
  });

const thuocTinh = (t: string, ten: string) => t.match(new RegExp(`(?:^|\\s)${ten}="([^"]*)"`))?.[1];
/** Ghép mọi đoạn <t> (chữ nhiều định dạng), bỏ phần phiên âm <rPh>. */
const chuTrong = (x: string) =>
  [...x.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => giaiMa(m[1])).join('');
/** "B3" → 1 (cột A là 0). */
const soCot = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] ?? 'A')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

/** Mở .xlsx (ArrayBuffer), trả các dòng của trang tính đầu; ô trống là ''. Ném Error có câu tiếng Việt nếu không đọc được. */
export function docXlsx(buf: ArrayBuffer): string[][] {
  if (buf.byteLength > TOI_DA_FILE) throw new Error('File lớn quá (tối đa 5 MB).');
  let f: Record<string, Uint8Array>;
  try {
    let tong = 0;
    f = unzipSync(new Uint8Array(buf), {
      filter: (x) =>
        /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(x.name) && (tong += x.originalSize) <= TOI_DA_XML,
    });
  } catch {
    throw new Error(LOI);
  }
  const doc = (ten: string) => (f[ten] ? new TextDecoder().decode(f[ten]) : '');

  const rId = thuocTinh(doc('xl/workbook.xml').match(/<sheet\b[^>]*>/)?.[0] ?? '', 'r:id');
  const rel = [...doc('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => thuocTinh(r, 'Id') === rId);
  const dich = rel && thuocTinh(rel, 'Target');
  const trang = doc(dich ? (dich.startsWith('/') ? dich.slice(1) : 'xl/' + dich) : 'xl/worksheets/sheet1.xml');
  if (!trang.includes('<sheetData')) throw new Error(LOI);

  const chung = [...doc('xl/sharedStrings.xml').matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) => chuTrong(m[1] ?? ''));
  const bang: string[][] = [];
  for (const d of trang.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = Number(thuocTinh(d[1], 'r')) || bang.length + 1;
    if (r > TOI_DA_DONG) break;
    const dong: string[] = [];
    for (const c of (d[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = thuocTinh(c[1], 'r');
      const cot = ref ? soCot(ref) : dong.length;
      const noi = c[2] ?? '';
      const v = noi.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      const kieu = thuocTinh(c[1], 't');
      const chu = kieu === 's' ? chung[Number(v)] ?? '' : kieu === 'inlineStr' ? chuTrong(noi) : v !== undefined ? giaiMa(v) : '';
      if (cot >= 0 && cot < 100) dong[cot] = chu.trim();
    }
    bang[r - 1] = Array.from(dong, (x) => x ?? '');
  }
  return Array.from(bang, (d) => d ?? []);
}
