// Đọc phần tiêu đề đầu đề giấy (trường, kì kiểm tra, môn, thời gian, mã đề) và nhận ra dòng không thuộc đề:
// ô họ tên/điểm và lời dặn học sinh ("Hãy chọn đáp án đúng… rồi tô vào phiếu").
import type { TieuDeDe } from '../kho-de';
import type { DongWord } from './dongWord';

/** Chỗ chắc chắn hết một mục tiêu đề (các ô của bảng tiêu đề được nối liền nhau). */
const HET = String.raw`(?=\s*(?:\n|$|(?:đề|bài)\s+(?:kiểm|thi|khảo|chính|số)|kiểm\s+tra|môn\s*:|môn\s|thời\s+gian|mã\s+đề|họ\s*,?\s*(?:và\s+)?tên|\(\s*đề))`;
const TRUONG = new RegExp(String.raw`(?:^|\s)(trường\s+[^\n]+?)${HET}`, 'giu');
const KY_THI = new RegExp(String.raw`(?:^|\s)((?:(?:đề|bài)\s+)?(?:kiểm\s+tra|thi|khảo\s+sát)\s[^\n]*?(?:\n\s*năm\s+học[^\n]*?)?)(?=\s*(?:\n|$|môn[\s:]|thời\s+gian|mã\s+đề|họ\s*,?\s*(?:và\s+)?tên|\(\s*đề))`, 'iu');
const MON = new RegExp(String.raw`(?:^|\s)(môn\s*(?:thi\s*)?:?\s*[^\n]+?)(?=\s*(?:\n|$|thời\s+gian|mã\s+đề|họ\s*,?\s*(?:và\s+)?tên|\(\s*đề))`, 'iu');
const THOI_GIAN = /(?:^|\s)(thời\s+gian[^\n]+?)(?=\s*(?:\n|$|mã\s+đề|họ\s*,?\s*(?:và\s+)?tên|\(\s*đề))/iu;
const MA_DE = /mã\s+đề(?:\s+thi)?\s*[:.]?\s*([a-z]?\d{1,4})/iu;

/** `dau` = các dòng trước câu hỏi đầu tiên. Không thấy mục nào thì undefined. */
export function docTieuDe(dau: Pick<DongWord, 'text'>[]): TieuDeDe | undefined {
  // Đường kẻ dưới tên trường ("──────", "____") không phải chữ tiêu đề.
  const chu = dau.map((d) => d.text.replace(/[\u2500-\u257f_=—]{2,}|-{3,}/g, ' ').replace(/[\s\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n');
  const lay = (r: RegExp) => (r.exec(chu)?.[1] ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
  // "trường" viết thường là chữ trong câu, không phải tên trường.
  const truong = [...chu.matchAll(TRUONG)].map((m) => m[1].trim()).find((t) => t.startsWith('T')) ?? '';
  const kq: TieuDeDe = { truong: truong.slice(0, 200), kyThi: lay(KY_THI), mon: lay(MON), thoiGian: lay(THOI_GIAN), maDe: lay(MA_DE) };
  return Object.values(kq).some(Boolean) ? kq : undefined;
}

const DONG_TIEU_DE =
  /^\W*(?:(?:sở|phòng)\s+(?:gd|giáo)|ubnd\s|trường\s+(?:thcs|thpt|tiểu|th\s|th&|ptdt|dtnt|phổ)|(?:đề|bài)\s+(?:kiểm\s+tra|thi|chính\s+thức|số|bài|khảo)|đề\s+bài|kiểm\s+tra\s|môn\s*:|thời\s+gian|mã\s+đề|họ\s*,?\s*(?:và\s+)?tên|lớp\s*:|năm\s+học|điểm\s*(?:\t|$|:)|lời\s+phê|\(\s*đề\s)/iu;
const BANG_TIEU_DE = /(?:đề|bài)\s+(?:kiểm\s+tra|thi)|mã\s+đề|lời\s+phê|thời\s+gian\s+làm/iu;
/** Dòng thuộc tiêu đề, ô họ tên, ô điểm (chỉ xét phía trước câu đầu tiên). */
export const laDongTieuDe = (d: Pick<DongWord, 'text' | 'bang'>) => (d.bang ? BANG_TIEU_DE.test(d.text) : d.text.length < 120) && (d.bang || DONG_TIEU_DE.test(d.text));

const LOI_DAN = /^[\s*(]*(?:(?:(?:em|các em)\s+)?hãy\s+(?:khoanh|chọn|tô|ghi|viết\s+(?:chữ|đáp))|khoanh\s+(?:tròn|vào)|chọn\s+(?:đáp|phương|câu|ý|một)|tô\s+|thí\s+sinh\s|học\s+sinh\s+(?:trả|làm|chọn|khoanh|tô|ghi))/iu;
/** Lời dặn cách làm bài trên giấy: thi trên máy không cần. */
export const laLoiDan = (t: string) => t.length < 250 && LOI_DAN.test(t);

/** "I. PHẦN TRẮC NGHIỆM (7 điểm)" → "PHẦN TRẮC NGHIỆM": số thứ tự và điểm do app tự tính. */
export const tenPhanWord = (t: string) =>
  t
    .replace(/^\W*(?:(?:phần|part)\s+(?:[ivx]+|\d{1,2})(?=[\s.:)\-–(]|$)|[ivx]+(?=\s*[.:)\-–]))[\s.:)\-–]*/iu, '')
    .replace(/\s*\([^()]*(?:điểm|đ|points?|marks?)[^()]*\)\s*[.:]?\s*$/iu, '')
    .replace(/\s+/g, ' ')
    .trim();
