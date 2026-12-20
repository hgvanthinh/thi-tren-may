// Công thức Toán trong chữ của đề (câu hỏi, phương án, ý, đoạn đọc): lưu thẳng dạng MathML `<math>…</math>` xen giữa chữ.
// Chữ cũ không có `<math` nên không đổi nghĩa. Trình duyệt tự vẽ MathML (Chrome/Cốc Cốc từ bản 109, Firefox), không cần thư viện.
// Đọc theo danh sách thẻ và thuộc tính cho phép, không dùng innerHTML: chữ giáo viên nhập không thể chạy mã trên máy học sinh.

export interface NutToan {
  ten: string;
  tt: Record<string, string>;
  con: (NutToan | string)[];
}
/** Một đoạn chữ thường, hoặc một công thức (nút `math`). */
export type DoanChu = string | NutToan;

const THE = new Set(
  'math mrow mi mn mo mtext mspace mfrac msqrt mroot msup msub msubsup munder mover munderover mmultiscripts mprescripts none mtable mtr mtd menclose mphantom mpadded mstyle'.split(' '),
);
const THUOC_TINH = new Set('display mathvariant stretchy accent accentunder linethickness notation columnalign fence separator largeop movablelimits displaystyle width'.split(' '));
const GIA_TRI = /^[\w.#%+-]*$/;
const KHOI = /<math\b[^>]*>[\s\S]*?<\/math>/g;

const THUC_THE: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: '\u00a0' };
export const giaiMaXml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] !== '#') return THUC_THE[g.toLowerCase()] ?? m;
    const n = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
    return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
  });

/** Đọc một khối `<math>…</math>`; có thẻ lạ hoặc thẻ đóng mở lệch thì trả null (khối đó để nguyên làm chữ). */
function docMathml(x: string): NutToan | null {
  const goc: NutToan = { ten: '', tt: {}, con: [] };
  const ngan = [goc];
  const re = /<(\/?)([a-z]+)((?:\s+[a-z]+="[^"<>]*")*)\s*(\/?)>|([^<]+)/y;
  while (re.lastIndex < x.length) {
    const m = re.exec(x);
    if (!m) return null;
    const cha = ngan[ngan.length - 1];
    if (m[5] !== undefined) {
      if (!/^[ \t\r\n]*$/.test(m[5])) cha.con.push(giaiMaXml(m[5]));
    } else if (m[1]) {
      if (ngan.length === 1 || cha.ten !== m[2]) return null;
      ngan.pop();
    } else {
      if (!THE.has(m[2])) return null;
      const tt: Record<string, string> = {};
      for (const a of m[3].matchAll(/([a-z]+)="([^"]*)"/g)) if (THUOC_TINH.has(a[1]) && GIA_TRI.test(a[2])) tt[a[1]] = a[2];
      const nut: NutToan = { ten: m[2], tt, con: [] };
      cha.con.push(nut);
      if (!m[4]) ngan.push(nut);
    }
  }
  const nut = goc.con[0];
  return ngan.length === 1 && goc.con.length === 1 && typeof nut !== 'string' && nut.ten === 'math' ? nut : null;
}

export const coCongThuc = (s: string) => s.includes('<math');

/** Tách chữ thành các đoạn chữ thường và công thức. */
export function tachCongThuc(s: string): DoanChu[] {
  if (!coCongThuc(s)) return [s];
  const kq: DoanChu[] = [];
  let tu = 0;
  for (const m of s.matchAll(KHOI)) {
    const nut = docMathml(m[0]);
    if (!nut) continue;
    if (m.index > tu) kq.push(s.slice(tu, m.index));
    kq.push(nut);
    tu = m.index + m[0].length;
  }
  if (tu < s.length) kq.push(s.slice(tu));
  return kq;
}

/** Chữ thô của công thức, gõ được bằng bàn phím (phân số a/b, mũ a^b, chỉ số a_b, căn √a): dùng cho đáp án trả lời ngắn. */
function tho(n: NutToan | string): string {
  if (typeof n === 'string') return n.replace(/\u2061/g, '');
  const c = n.con.map(tho);
  const nhom = (s = '') => (s.length > 1 ? `(${s})` : s);
  switch (n.ten) {
    case 'mfrac': return `${nhom(c[0])}/${nhom(c[1])}`;
    case 'msup': return `${c[0]}^${nhom(c[1])}`;
    case 'msub': return `${c[0]}_${nhom(c[1])}`;
    case 'msqrt': return `√${nhom(c.join(''))}`;
    default: return c.join('');
  }
}

/** Bỏ công thức thành chữ thô; chữ không có công thức giữ nguyên. */
export const chuTho = (s: string) => (coCongThuc(s) ? tachCongThuc(s).map(tho).join('') : s);
