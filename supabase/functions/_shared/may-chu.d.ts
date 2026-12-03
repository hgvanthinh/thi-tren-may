// Kiểu cho tệp sinh ra may-chu.js (mã gốc: src/may-chu.ts).
export class LoiDe extends Error {}
export function dongBangDe(noiDung: unknown): Promise<{
  ban_hs: unknown; ban_dap_an: Record<string, unknown>; ds_cau: Record<string, string>; diem_toi_da: number; ma_bam: string;
}>;
export function chamBai(baiLam: unknown, dapAn: unknown, chapNhan?: Record<string, string[]>): {
  diem: number; diem_toi_da: number; diem_10: number; chi_tiet: Record<string, { tiLe: number; diem: number }>;
};
