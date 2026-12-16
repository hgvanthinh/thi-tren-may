// Xếp phương án như đề giấy: ngắn thì 4 phương án một dòng, vừa thì 2, dài thì mỗi phương án một dòng.

export const KHE_COT = 8;

export function soCot(chu: string[]): 1 | 2 | 4 {
  const dai = Math.max(0, ...chu.map((c) => c.trim().length));
  if (dai <= 13 && chu.length === 4) return 4;
  return dai <= 34 ? 2 : 1;
}

/** Giá trị grid-template-columns; màn hẹp tự rút bớt cột. */
export function cotPhuongAn(chu: string[]): string {
  const n = soCot(chu);
  if (n === 1) return 'minmax(0, 1fr)';
  return `repeat(auto-fill, minmax(min(100%, max(${n === 4 ? 150 : 260}px, calc((100% - ${(n - 1) * KHE_COT}px) / ${n} - 0.1px))), 1fr))`;
}
