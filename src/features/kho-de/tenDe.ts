// Tên đề: phần thuần (không Firebase) để test được.

/** Độ dài tên đề, khớp luật Firestore (chuoi(ten, 1, 200)). */
export const TEN_DE_TOI_DA = 200;

/** "Đề X" → "Đề X (bản sao)"; đã có thì "Đề X (bản sao 2)", "(bản sao 3)"… Nhân bản một bản sao thì bỏ đuôi cũ. */
export function tenBanSao(ten: string, dsTen: string[]): string {
  const goc = ten.replace(/ \(bản sao( \d+)?\)$/, '').slice(0, TEN_DE_TOI_DA - 16);
  const co = new Set(dsTen);
  let kq = `${goc} (bản sao)`;
  for (let i = 2; co.has(kq); i++) kq = `${goc} (bản sao ${i})`;
  return kq;
}
