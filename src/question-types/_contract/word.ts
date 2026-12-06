// Đọc đáp án thô ghi cuối đề Word. Dùng chung cho phần tuWord của các dạng câu.
const MA_DS = /(?<![\p{L}])([a-d])\s*[-–:.)=]*\s*(đúng|sai|đ|s|true|false|t|f)(?![\p{L}])/giu;

const laDung = (t: string) => ['đúng', 'đ', 'true', 't'].includes(t.toLowerCase());

/** "a-Đ, b-S, c-Đ, d-S" → [true,false,true,false]; thiếu ý nào thì undefined ở ý đó. */
export function docDungSai(raw: string | undefined): (boolean | undefined)[] | null {
  if (!raw) return null;
  const kq: (boolean | undefined)[] = [undefined, undefined, undefined, undefined];
  let dem = 0;
  for (const m of raw.matchAll(MA_DS)) {
    const i = 'abcd'.indexOf(m[1].toLowerCase());
    if (kq[i] === undefined) dem++;
    kq[i] = laDung(m[2]);
  }
  if (dem) return kq;
  // Dạng viết liền "Đ S Đ S" / "ĐSĐS": đúng 4 chữ theo thứ tự.
  const chu = [...raw.replace(/[^\p{L}]/gu, '')];
  if (chu.length === 4 && chu.every((c) => /^[đsDSĐtfTF]$/u.test(c))) return chu.map((c) => laDung(c));
  return null;
}

/** "B", "B.", "b) went" → chỉ số 0..; không phải một chữ cái phương án thì -1. */
export function docChuCai(raw: string | undefined, soPa: number): number {
  const m = raw?.trim().match(/^\W*([A-Fa-f])(?![\p{L}])/u);
  const i = m ? 'abcdef'.indexOf(m[1].toLowerCase()) : -1;
  return i >= 0 && i < soPa ? i : -1;
}
