// Đọc file .docx thành các dòng chữ kèm dấu "được tô" (gạch chân / màu / tô nền / in đậm). Không dính Firebase, không cần DOM.
import { unzipSync } from 'fflate';
import { docHtml, htmlTuMht } from './docHtml';
import { ommlSangMathml } from './omml';
import { DAU_DAM, DAU_NOI, type DongWord } from './dongWord';

export { DAU_DAM, DAU_NOI, type DongWord };
export interface KetQuaDocx {
  dong: DongWord[];
  /** Có đoạn dùng đánh số tự động của Word (chữ "A." "Câu 1" không nằm trong văn bản). */
  danhSoTuDong: boolean;
}

export const TOI_DA_FILE = 10 * 1024 * 1024;
const TOI_DA_XML = 30 * 1024 * 1024;

const THUC_THE: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const giaiMa = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const n = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return THUC_THE[g.toLowerCase()] ?? m;
  });

const thuocTinh = (t: string, ten: string) => t.match(new RegExp(`${ten}="([^"]*)"`))?.[1];
const bat = (t: string) => !['0', 'false', 'none'].includes(thuocTinh(t, 'w:val') ?? '');

/** Màu đỏ/cam/tím…: không phải đen, xám, trắng thì coi là có chủ ý đánh dấu. */
function mauNoi(hex: string | undefined): boolean {
  if (!hex || hex === 'auto' || !/^[0-9a-f]{6}$/i.test(hex)) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(r, g, b) - Math.min(r, g, b) > 60;
}

/**
 * Đọc `word/document.xml` bằng bộ tách thẻ đơn giản (đủ cho đoạn, bảng, chữ và định dạng chữ).
 * `khoiHtml(rId)`: các dòng của một khối HTML nhúng (`<w:altChunk r:id>`), có ở file Word xuất từ web như giaoviendoimoi.com.
 */
export function docXml(xml: string, khoiHtml?: (rId: string) => DongWord[]): KetQuaDocx {
  const dong: DongWord[] = [];
  let danhSoTuDong = false;
  let text = '';
  let dau: number[] = [];
  let hinh = false;
  let trongBang = 0;
  let o: { text: string; dau: number[]; hinh: boolean }[] = []; // các đoạn trong một ô
  let hang: string[] = [];
  let hangHinh = false;
  let trongRun = false;
  let dam = false, noi = false;
  let trongT = false;

  const khep = () => {
    const d: DongWord = { text, dau, bang: false, hinh };
    text = '';
    dau = [];
    hinh = false;
    if (trongBang) o.push(d);
    else dong.push(...tachDong(d));
  };
  const them = (s: string) => {
    const m = (noi ? DAU_NOI : 0) | (dam ? DAU_DAM : 0);
    text += s;
    for (let i = 0; i < s.length; i++) dau.push(m);
  };

  const re = /<(\/?)([\w:]+)([^>]*?)(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    if (m[5] !== undefined) {
      if (trongT) them(giaiMa(m[5]));
      continue;
    }
    const dong_ = m[1] === '/';
    const ten = m[2];
    const tt = m[3];
    if (ten === 'w:p') {
      if (dong_) khep();
      else if (text) khep();
    } else if (ten === 'w:tbl') {
      trongBang += dong_ ? -1 : 1;
      if (trongBang < 0) trongBang = 0;
    } else if (ten === 'w:tc' && dong_) {
      hang.push(o.map((x) => x.text).join(' ').trim());
      hangHinh ||= o.some((x) => x.hinh);
      o = [];
    } else if (ten === 'w:tr' && dong_) {
      const t = hang.join('	');
      dong.push({ text: t, dau: Array(t.length).fill(0), bang: true, hinh: hangHinh });
      hang = [];
      hangHinh = false;
    } else if (ten === 'w:r') {
      trongRun = !dong_;
      dam = noi = false;
    } else if (ten === 'w:t') {
      trongT = !dong_ && !m[4];
    } else if (ten === 'w:tab' && !dong_) them('\t');
    else if ((ten === 'w:br' || ten === 'w:cr') && !dong_) them('\n');
    else if (ten === 'w:numPr' && !dong_) danhSoTuDong = true;
    else if (ten === 'w:altChunk' && !dong_) {
      if (text) khep();
      const id = thuocTinh(tt, 'r:id');
      if (id && khoiHtml && !trongBang) dong.push(...khoiHtml(id));
    }
    else if (ten === 'm:oMath' && !dong_ && !m[4]) {
      // Công thức Equation: chuyển cả khối sang MathML, dấu tô/gạch chân/in đậm lấy theo chữ trong công thức.
      const het = xml.indexOf('</m:oMath>', re.lastIndex);
      const khoi = xml.slice(m.index, het < 0 ? xml.length : het + 10);
      re.lastIndex = m.index + khoi.length;
      const ct = ommlSangMathml(khoi);
      let d = 0;
      for (const x of khoi.matchAll(/<w:(b|u|highlight|color)\b([^>]*?)\/?>/g)) {
        if (x[1] === 'b' && bat(x[2])) d |= DAU_DAM;
        else if ((x[1] === 'color' ? mauNoi(thuocTinh(x[2], 'w:val')) : bat(x[2]))) d |= DAU_NOI;
      }
      text += ct;
      for (let i = 0; i < ct.length; i++) dau.push(d);
    } else if (/^w:(drawing|pict|object)$/.test(ten)) {
      if (!dong_) hinh = true;
    } else if (trongRun && !dong_) {
      if (ten === 'w:b' && bat(tt)) dam = true;
      else if (ten === 'w:u' && bat(tt)) noi = true;
      else if (ten === 'w:highlight' && bat(tt)) noi = true;
      else if (ten === 'w:color' && mauNoi(thuocTinh(tt, 'w:val'))) noi = true;
    }
  }
  if (text) khep();
  return { dong, danhSoTuDong };
}

/** Một đoạn có xuống dòng mềm (Shift+Enter) tách thành nhiều dòng, giữ dấu theo ký tự. */
function tachDong(d: DongWord): DongWord[] {
  if (!d.text.includes('\n')) return [d];
  const kq: DongWord[] = [];
  let tu = 0;
  for (const phan of d.text.split('\n')) {
    kq.push({ ...d, text: phan, dau: d.dau.slice(tu, tu + phan.length) });
    tu += phan.length + 1;
  }
  return kq;
}

/** Mở file .docx (ArrayBuffer) và đọc nội dung chính. Ném Error có câu tiếng Việt nếu không phải .docx hợp lệ. */
export function docDocx(buf: ArrayBuffer): KetQuaDocx {
  if (buf.byteLength > TOI_DA_FILE) throw new Error('File lớn quá (tối đa 10 MB).');
  let f: Record<string, Uint8Array>;
  let xml: string;
  try {
    let tong = 0;
    f = unzipSync(new Uint8Array(buf), {
      filter: (x) =>
        (x.name === 'word/document.xml' || x.name === 'word/_rels/document.xml.rels' || /^word\/[^/]+\.(?:mht|mhtml|html?)$/i.test(x.name)) &&
        (tong += x.originalSize) <= TOI_DA_XML,
    });
    const b = f['word/document.xml'];
    if (!b) throw new Error('x');
    xml = new TextDecoder().decode(b);
  } catch {
    throw new Error('Không mở được file. Chỉ đọc file .docx (Word: Lưu thành → .docx, không dùng .doc cũ).');
  }
  const rels = f['word/_rels/document.xml.rels'] ? new TextDecoder().decode(f['word/_rels/document.xml.rels']) : '';
  const khoiHtml = (id: string): DongWord[] => {
    const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((r) => r[0]).find((r) => thuocTinh(r, 'Id') === id);
    const dich = rel && thuocTinh(rel, 'Target');
    if (!dich) return [];
    const ten = dich.startsWith('/') ? dich.slice(1) : `word/${dich}`;
    const b = f[ten];
    return b ? docHtml(htmlTuMht(new TextDecoder().decode(b))) : [];
  };
  return docXml(xml, khoiHtml);
}
