// Tệp .xlsx tối thiểu (một trang tính, chữ viết thẳng trong ô, dòng đầu in đậm), nén bằng fflate.
// Không dùng thư viện Excel: chỉ cần ghi bảng điểm, không cần đọc hay công thức.
import { strToU8, zipSync } from 'fflate';

export type O = string | number | null;

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
// Bỏ ký tự điều khiển XML không cho phép (trừ tab, xuống dòng).
// eslint-disable-next-line no-control-regex
const xml = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => ESC[c]);

/** Số cột → chữ: 0 → A, 26 → AA. */
function tenCot(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Kiểu ô (thứ tự trong cellXfs của styles.xml). */
const KIEU = { thuong: 0, dam: 1, tieuDe: 2, phuDe: 3, khung: 4, khungDam: 5 } as const;

function o(v: O, ref: string, kieu: number): string {
  const s = kieu ? ` s="${kieu}"` : '';
  if (v === null || v === '') return kieu >= KIEU.khung ? `<c r="${ref}"${s}/>` : '';
  if (typeof v === 'number') return Number.isFinite(v) ? `<c r="${ref}"${s}><v>${v}</v></c>` : '';
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
}

const DAU = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org';

/** Tên trang tính: tối đa 31 ký tự, không có []:*?/\. */
const tenTrangHopLe = (s: string) => s.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Trang 1';

/**
 * `bang[0]` là dòng tiêu đề cột (in đậm). `rongCot`: độ rộng từng cột (đơn vị ký tự).
 * `tieuDe`: các dòng đầu trang trên bảng (dòng đầu chữ to in đậm, các dòng sau in đậm), gộp ô hết bề ngang bảng, căn giữa; chừa một dòng trống trước bảng.
 * `khung`: kẻ khung mọi ô của bảng, dòng tiêu đề cột tô nền xám (để in).
 */
export function taoXlsx(tenTrang: string, bang: O[][], rongCot: number[] = [], them: { tieuDe?: string[]; khung?: boolean } = {}): Uint8Array {
  const cols = rongCot.length
    ? `<cols>${rongCot.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    : '';
  const tieuDe = them.tieuDe ?? [];
  const lech = tieuDe.length ? tieuDe.length + 1 : 0;
  const rong = Math.max(1, ...bang.map((d) => d.length));
  const dongDau = tieuDe.map((t, r) => `<row r="${r + 1}">${o(t, 'A' + (r + 1), r === 0 ? KIEU.tieuDe : KIEU.phuDe)}</row>`).join('');
  const kieuO = (r: number) => (them.khung ? (r === 0 ? KIEU.khungDam : KIEU.khung) : r === 0 ? KIEU.dam : KIEU.thuong);
  const rows =
    dongDau +
    bang.map((dong, r) => `<row r="${r + lech + 1}">${dong.map((v, c) => o(v, tenCot(c) + (r + lech + 1), kieuO(r))).join('')}</row>`).join('');
  const gop =
    tieuDe.length && rong > 1
      ? `<mergeCells count="${tieuDe.length}">${tieuDe.map((_, r) => `<mergeCell ref="A${r + 1}:${tenCot(rong - 1)}${r + 1}"/>`).join('')}</mergeCells>`
      : '';
  const tep: Record<string, string> = {
    '[Content_Types].xml':
      `${DAU}<Types xmlns="${NS}/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '</Types>',
    '_rels/.rels':
      `${DAU}<Relationships xmlns="${NS}/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      '</Relationships>',
    'xl/workbook.xml':
      `${DAU}<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${xml(tenTrangHopLe(tenTrang))}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      `${DAU}<Relationships xmlns="${NS}/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>',
    'xl/styles.xml':
      `${DAU}<styleSheet xmlns="${NS}/spreadsheetml/2006/main">` +
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFE7E9F7"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/><diagonal/></border></borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
      '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +
      '</cellXfs></styleSheet>',
    'xl/worksheets/sheet1.xml': `${DAU}<worksheet xmlns="${NS}/spreadsheetml/2006/main">${cols}<sheetData>${rows}</sheetData>${gop}</worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(tep).map(([k, v]) => [k, strToU8(v)])));
}

/** Gộp nhiều tệp vào một zip; tên trùng thì thêm " (2)", " (3)". */
export function taoZip(ds: { ten: string; duLieu: Uint8Array }[]): Uint8Array {
  const kq: Record<string, Uint8Array> = {};
  for (const t of ds) {
    const cham = t.ten.lastIndexOf('.');
    const [goc, duoi] = cham > 0 ? [t.ten.slice(0, cham), t.ten.slice(cham)] : [t.ten, ''];
    let ten = t.ten;
    for (let i = 2; ten in kq; i++) ten = `${goc} (${i})${duoi}`;
    kq[ten] = t.duLieu;
  }
  return zipSync(kq, { level: 0 });
}
