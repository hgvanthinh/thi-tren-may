// Đọc phần HTML nhúng trong file Word (altChunk) thành các dòng chữ kèm dấu, cùng khuôn với docXml.
// File Word của giaoviendoimoi.com (Tạo đề thi AI...) không có chữ trong document.xml: cả đề là một trang HTML gói MHT
// (word/afchunkN.mht) mà Word tự dựng lại khi mở. Không cần DOM: tách thẻ bằng regex như docXml.
import { DAU_DAM, DAU_NOI, type DongWord } from './dongWord';

/** Lấy phần text/html của gói MHT (quoted-printable) thành chuỗi HTML. Không phải MHT thì trả nguyên chuỗi. */
export function htmlTuMht(mht: string): string {
  const ranh = mht.match(/boundary="?([^"\r\n;]+)"?/i)?.[1];
  const phan = ranh ? mht.split(`--${ranh}`) : [mht];
  for (const p of phan) {
    const tach = p.search(/\r?\n\r?\n/);
    if (tach < 0) continue;
    const dau = p.slice(0, tach);
    if (ranh && !/content-type:\s*text\/html/i.test(dau)) continue;
    const than = p.slice(tach).replace(/^\r?\n\r?\n/, '');
    return /quoted-printable/i.test(dau) ? giaiQp(than) : than;
  }
  return mht;
}

/** Quoted-printable: bỏ ngắt dòng mềm "=\n", gom các "=XX" liền nhau thành byte UTF-8. */
function giaiQp(s: string): string {
  const td = new TextDecoder();
  return s.replace(/=\r?\n/g, '').replace(/(?:=[0-9A-F]{2})+/gi, (m) => td.decode(new Uint8Array(m.slice(1).split('=').map((h) => parseInt(h, 16)))));
}

const THUC_THE: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', ensp: ' ', emsp: ' ', thinsp: ' ' };
const giaiMa = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const n = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : '';
    }
    return THUC_THE[g.toLowerCase()] ?? m;
  });

const KHONG_DONG = new Set(['br', 'img', 'hr', 'meta', 'link', 'col', 'input', 'wbr', 'area', 'base', 'source']);
const KHOI = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'ul', 'ol', 'blockquote', 'pre', 'section', 'article', 'table', 'hr']);
const BO_CA_THE = new Set(['head', 'style', 'script', 'title', 'xml']);
const MAU_TRUNG_TINH = new Set(['black', 'white', 'gray', 'grey', 'silver', 'inherit', 'initial', 'unset', 'currentcolor', 'transparent', 'auto', 'windowtext', 'none']);

/** Màu có chủ ý (đỏ, xanh, vàng tô nền...), không phải đen/xám/trắng. */
function mauNoi(v: string): boolean {
  const s = v.trim().toLowerCase();
  let rgb: number[] | null = null;
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})\b/);
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else {
    const r = s.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)(?:\D+([\d.]+))?/);
    if (r) {
      if (r[4] !== undefined && Number(r[4]) === 0) return false;
      rgb = [r[1], r[2], r[3]].map(Number);
    }
  }
  if (rgb) return Math.max(...rgb) - Math.min(...rgb) > 60;
  const ten = s.match(/^[a-z]+/)?.[0];
  return !!ten && !MAU_TRUNG_TINH.has(ten);
}

/** Dấu một thẻ thêm vào chữ bên trong nó (in đậm / gạch chân, màu, tô nền). */
function dauThe(ten: string, tt: string): number {
  let d = 0;
  if (ten === 'b' || ten === 'strong') d |= DAU_DAM;
  if (ten === 'u' || ten === 'ins' || ten === 'mark') d |= DAU_NOI;
  if (ten === 'font' && mauNoi(tt.match(/\bcolor\s*=\s*"?([^"\s>]+)/i)?.[1] ?? '')) d |= DAU_NOI;
  const css = tt.match(/\bstyle\s*=\s*"([^"]*)"/i)?.[1] ?? tt.match(/\bstyle\s*=\s*'([^']*)'/i)?.[1];
  if (css) {
    for (const khai of giaiMa(css).split(';')) {
      const i = khai.indexOf(':');
      if (i < 0) continue;
      const k = khai.slice(0, i).trim().toLowerCase();
      const v = khai.slice(i + 1).trim().toLowerCase();
      if (k === 'font-weight' && (/bold/.test(v) || Number(v) >= 600)) d |= DAU_DAM;
      else if ((k === 'text-decoration' || k === 'text-decoration-line' || k === 'text-underline') && /underline|single/.test(v)) d |= DAU_NOI;
      else if ((k === 'color' || k === 'background' || k === 'background-color' || k === 'mso-highlight') && mauNoi(v)) d |= DAU_NOI;
    }
  }
  return d;
}

/** HTML → các dòng: đoạn/tiêu đề/mục danh sách thành dòng, hàng bảng thành dòng `bang` (ô cách nhau bằng \t). */
export function docHtml(html: string): DongWord[] {
  const dong: DongWord[] = [];
  let text = '';
  let dau: number[] = [];
  let hinh = false;
  let bang = 0;
  let o = ''; // chữ của ô đang đọc
  let trongO = false;
  let hang: string[] = [];
  let hangHinh = false;
  const ngan: { ten: string; dau: number; tab: boolean }[] = [];
  let bo = 0; // đang ở trong head/style/script

  const khep = () => {
    if (bang) {
      if (trongO && text.trim()) o += (o ? ' ' : '') + text.trim();
      hangHinh ||= hinh;
    } else if (text.trim()) {
      dong.push({ text, dau, bang: false, hinh });
    }
    text = '';
    dau = [];
    hinh = false;
  };
  const them = (s: string) => {
    if (ngan.some((n) => n.tab)) return; // nội dung của span tab (chỉ là &nbsp; giữ chỗ)
    const m = ngan.reduce((a, n) => a | n.dau, 0);
    s = s.replace(/[\r\n\t ]+/g, ' ');
    if (!text || /\s$/.test(text)) s = s.replace(/^ /, '');
    text += s;
    for (let i = 0; i < s.length; i++) dau.push(m);
  };

  const re = /<!--([\s\S]*?)-->|<!\[[^\]]*\]>|<!\w[^>]*>|<(\/?)([a-zA-Z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>|([^<]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) {
      if (!bo && /msEquation|<m:oMath|<v:|<w:drawing/i.test(m[1])) hinh = true; // công thức Word: phần chữ $…$ đi kèm vẫn được đọc
      continue;
    }
    if (m[6] !== undefined) {
      if (!bo) them(giaiMa(m[6]));
      continue;
    }
    if (m[3] === undefined) continue; // <![if …]>, <!DOCTYPE>
    const dong_ = m[2] === '/';
    const ten = m[3].toLowerCase();
    const tt = m[4];
    if (BO_CA_THE.has(ten) || ten === 'svg') {
      if (ten === 'svg' && !dong_ && !bo) hinh = true; // hình vẽ: bỏ chữ bên trong
      if (!m[5]) bo = Math.max(0, bo + (dong_ ? -1 : 1));
      continue;
    }
    if (bo) continue;
    if (ten === 'br') {
      if (!dong_) {
        khep();
      }
      continue;
    }
    if (ten === 'img' || ten === 'object' || ten === 'v:imagedata' || ten === 'v:shape') {
      if (!dong_) hinh = true;
      continue;
    }
    if (ten === 'table') {
      khep();
      bang += dong_ ? -1 : 1;
      if (bang < 0) bang = 0;
      continue;
    }
    if (bang && (ten === 'td' || ten === 'th')) {
      khep();
      if (dong_) {
        hang.push(o.trim());
        o = '';
        trongO = false;
      } else {
        o = '';
        trongO = true;
      }
      continue;
    }
    if (bang && ten === 'tr') {
      khep();
      if (dong_ && hang.length) {
        const t = hang.join('\t');
        dong.push({ text: t, dau: Array(t.length).fill(0), bang: true, hinh: hangHinh });
      }
      hang = [];
      hangHinh = false;
      continue;
    }
    if (KHOI.has(ten)) {
      khep();
      continue;
    }
    if (KHONG_DONG.has(ten) || m[5]) continue;
    if (dong_) {
      const i = ngan.map((n) => n.ten).lastIndexOf(ten);
      if (i >= 0) ngan.length = i;
      continue;
    }
    // Span tab của Word (mso-tab-count) và phương án xếp cột (exam-opt): ngăn bằng \t để tách được "A. … B. …".
    const tab = /mso-tab-count/i.test(tt);
    if (tab || /\bclass\s*=\s*"[^"]*\bexam-opt\b/i.test(tt)) {
      const truoc = ngan.some((n) => n.tab);
      if (!truoc && text && !/\s$/.test(text)) {
        text += '\t';
        dau.push(0);
      }
    }
    ngan.push({ ten, dau: dauThe(ten, tt), tab });
  }
  khep();
  return dong;
}
