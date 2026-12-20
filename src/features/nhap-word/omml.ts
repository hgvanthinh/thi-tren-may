// Chuyển công thức Equation của Word (OMML, thẻ <m:oMath>) sang MathML để trình duyệt tự vẽ (khuôn lưu: core/utils/congThuc.ts).
// Công thức MathType là đối tượng nhúng (w:object), không phải OMML: chưa đọc được.
import { giaiMaXml } from '../../core/utils/congThuc';

interface Nut {
  ten: string;
  tt: Record<string, string>;
  con: Nut[];
  chu: string;
}

function docXmlNho(x: string): Nut {
  const goc: Nut = { ten: '', tt: {}, con: [], chu: '' };
  const ngan = [goc];
  for (const m of x.matchAll(/<(\/?)([\w:]+)([^>]*?)(\/?)>|([^<]+)/g)) {
    const cha = ngan[ngan.length - 1];
    if (m[5] !== undefined) cha.chu += giaiMaXml(m[5]);
    else if (m[1]) {
      if (ngan.length > 1) ngan.pop();
    } else {
      const nut: Nut = { ten: m[2], tt: Object.fromEntries([...m[3].matchAll(/([\w:]+)="([^"]*)"/g)].map((a) => [a[1], giaiMaXml(a[2])])), con: [], chu: '' };
      cha.con.push(nut);
      if (!m[4]) ngan.push(nut);
    }
  }
  return goc;
}

const con = (n: Nut | undefined, ten: string) => n?.con.find((c) => c.ten === ten);
const cacCon = (n: Nut, ten: string) => n.con.filter((c) => c.ten === ten);
const val = (n: Nut | undefined, ten: string) => con(n, ten)?.tt['m:val'];
/** Cờ bật/tắt của OMML: có thẻ mà không ghi m:val nghĩa là bật. */
const bat = (n: Nut | undefined, ten: string) => {
  const c = con(n, ten);
  return !!c && !['0', 'off', 'false'].includes(c.tt['m:val'] ?? '1');
};
/** Ký tự (ngoặc, dấu tổng…): thẻ có mà m:val rỗng nghĩa là không có ký tự. */
const kyTu = (pr: Nut | undefined, ten: string, macDinh: string) => {
  const c = con(pr, ten);
  return c ? (c.tt['m:val'] ?? '') : macDinh;
};
/** Chữ trong MathML: thoát ký tự đặc biệt; khoảng trắng viết thành &#160; để bộ tách đề không nhầm với chữ ngoài công thức. */
const thoat = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\s/g, '&#160;');
const mo = (s: string) => (s ? `<mo>${thoat(s)}</mo>` : '');
/** Dấu trên chữ (mũ, ngã, gạch, mũi tên): Word ghi dấu kết hợp, MathML cần dấu đứng riêng. */
const DAU_TREN: Record<string, string> = {
  '\u0300': '`', '\u0301': '\u00b4', '\u0302': '^', '\u0303': '~', '\u0304': '\u00af', '\u0305': '\u00af', '\u0306': '\u02d8',
  '\u0307': '\u02d9', '\u0308': '\u00a8', '\u030c': '\u02c7', '\u20d6': '\u2190', '\u20d7': '\u2192', '\u20e1': '\u2194',
};

/** Một đoạn chữ trong công thức: số → mn, chữ cái → mi, còn lại → mo. */
function chuRun(n: Nut): string {
  const t = cacCon(n, 'm:t').map((x) => x.chu).join('') + cacCon(n, 'w:t').map((x) => x.chu).join('');
  const pr = con(n, 'm:rPr');
  if (n.ten === 'w:r' || con(pr, 'm:nor')) return t ? `<mtext>${thoat(t)}</mtext>` : '';
  const dung = val(pr, 'm:sty') === 'p' ? ' mathvariant="normal"' : '';
  let kq = '';
  for (const m of t.matchAll(/(\d+(?:[.,]\d+)*)|(\p{L})|(\s+)|([^])/gu)) {
    if (m[1]) kq += `<mn>${m[1]}</mn>`;
    else if (m[2]) kq += `<mi${dung}>${thoat(m[2])}</mi>`;
    else if (m[4]) kq += mo(m[4]);
  }
  return kq;
}

const hang = (n: Nut | undefined): string => (n ? n.con.map(doi).join('') : '');
const e = (n: Nut | undefined) => `<mrow>${hang(n)}</mrow>`;

function doi(n: Nut): string {
  const pr = con(n, n.ten + 'Pr');
  const ee = () => e(con(n, 'm:e'));
  switch (n.ten) {
    case 'm:r':
    case 'w:r':
      return chuRun(n);
    case 'm:f': {
      const [tu, mau] = [e(con(n, 'm:num')), e(con(n, 'm:den'))];
      const loai = val(pr, 'm:type');
      if (loai === 'lin') return `<mrow>${tu}<mo>/</mo>${mau}</mrow>`;
      return `<mfrac${loai === 'noBar' ? ' linethickness="0"' : ''}>${tu}${mau}</mfrac>`;
    }
    case 'm:sSup':
      return `<msup>${ee()}${e(con(n, 'm:sup'))}</msup>`;
    case 'm:sSub':
      return `<msub>${ee()}${e(con(n, 'm:sub'))}</msub>`;
    case 'm:sSubSup':
      return `<msubsup>${ee()}${e(con(n, 'm:sub'))}${e(con(n, 'm:sup'))}</msubsup>`;
    case 'm:sPre':
      return `<mmultiscripts>${ee()}<mprescripts/>${e(con(n, 'm:sub'))}${e(con(n, 'm:sup'))}</mmultiscripts>`;
    case 'm:rad': {
      const bac = con(n, 'm:deg');
      return bat(pr, 'm:degHide') || !hang(bac) ? `<msqrt>${ee()}</msqrt>` : `<mroot>${ee()}${e(bac)}</mroot>`;
    }
    case 'm:d': {
      const giua = mo(kyTu(pr, 'm:sepChr', '|'));
      return `<mrow>${mo(kyTu(pr, 'm:begChr', '('))}${cacCon(n, 'm:e').map(e).join(giua)}${mo(kyTu(pr, 'm:endChr', ')'))}</mrow>`;
    }
    case 'm:nary': {
      const dau = mo(kyTu(pr, 'm:chr', '\u222b'));
      const tren = val(pr, 'm:limLoc') === 'undOvr';
      const [duoi, tren_] = [bat(pr, 'm:subHide') ? '' : e(con(n, 'm:sub')), bat(pr, 'm:supHide') ? '' : e(con(n, 'm:sup'))];
      const gioiHan =
        duoi && tren_ ? `<${tren ? 'munderover' : 'msubsup'}>${dau}${duoi}${tren_}</${tren ? 'munderover' : 'msubsup'}>`
        : duoi ? `<${tren ? 'munder' : 'msub'}>${dau}${duoi}</${tren ? 'munder' : 'msub'}>`
        : tren_ ? `<${tren ? 'mover' : 'msup'}>${dau}${tren_}</${tren ? 'mover' : 'msup'}>`
        : dau;
      return `<mrow>${gioiHan}${ee()}</mrow>`;
    }
    case 'm:func':
      return `<mrow>${e(con(n, 'm:fName'))}<mo>&#x2061;</mo>${ee()}</mrow>`;
    case 'm:limLow':
      return `<munder>${ee()}${e(con(n, 'm:lim'))}</munder>`;
    case 'm:limUpp':
      return `<mover>${ee()}${e(con(n, 'm:lim'))}</mover>`;
    case 'm:acc': {
      const k = kyTu(pr, 'm:chr', '\u0302');
      return `<mover accent="true">${ee()}${mo(DAU_TREN[k] ?? k)}</mover>`;
    }
    case 'm:bar':
      return val(pr, 'm:pos') === 'top' ? `<mover accent="true">${ee()}<mo>\u00af</mo></mover>` : `<munder accentunder="true">${ee()}<mo>_</mo></munder>`;
    case 'm:groupChr': {
      const k = mo(kyTu(pr, 'm:chr', '\u23df'));
      return val(pr, 'm:pos') === 'top' ? `<mover>${ee()}${k}</mover>` : `<munder>${ee()}${k}</munder>`;
    }
    case 'm:borderBox':
      return `<menclose notation="box">${ee()}</menclose>`;
    case 'm:phant':
      return `<mphantom>${ee()}</mphantom>`;
    case 'm:m':
      return `<mtable>${cacCon(n, 'm:mr').map((r) => `<mtr>${cacCon(r, 'm:e').map((c) => `<mtd>${e(c)}</mtd>`).join('')}</mtr>`).join('')}</mtable>`;
    case 'm:eqArr':
      return `<mtable>${cacCon(n, 'm:e').map((c) => `<mtr><mtd columnalign="left">${e(c)}</mtd></mtr>`).join('')}</mtable>`;
    default:
      // Thẻ định dạng (…Pr, m:ctrlPr) bỏ; thẻ bọc khác (m:box, m:e, m:oMath…) lấy phần bên trong.
      return /Pr$/.test(n.ten) ? '' : hang(n);
  }
}

/** `xml` = trọn một thẻ <m:oMath>…</m:oMath> của document.xml. Công thức rỗng trả ''. */
export function ommlSangMathml(xml: string): string {
  const trong = hang(docXmlNho(xml));
  return trong ? `<math>${trong}</math>` : '';
}
