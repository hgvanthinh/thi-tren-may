/** Quy điểm thô về thang 10, làm tròn 2 chữ số (research R9). */
export function quyThang10(diem: number, toiDa: number): number {
  if (!(toiDa > 0)) return 0;
  return Math.round((diem / toiDa) * 1000) / 100;
}
