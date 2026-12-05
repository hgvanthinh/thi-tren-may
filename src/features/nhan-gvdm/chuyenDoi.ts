// Chuyển lớp / bộ câu hỏi GVĐM gửi sang (qua langNghe.ts) thành khuôn của app. Không dính Firebase.
// Khuôn gói (phienBan 1) có bản gốc ở kho GVĐM: src/core/utils/thiTrenMay.ts. Đổi khuôn phải sửa CẢ HAI và tăng phienBan,
// nếu không gói bị từ chối ở goiGvdmSchema và giáo viên bấm nút bên GVĐM mà không thấy gì.
import { z } from 'zod';
import { dangCauNhap } from '../../question-types/registry.import';
import type { CauGvdm, DangCauNhap } from '../../question-types/_contract/types';
import { GOI_TOI_DA_CAU } from '../../core/constants/hangSo';
import type { HocSinhMoi } from '../lop-hoc';

const chu = (toiDa: number) => z.string().max(toiDa);

const cauSchema = z.object({
  type: chu(40),
  question: chu(20000),
  answers: z.array(z.object({ text: chu(5000), isCorrect: z.boolean() })).max(20).optional(),
  statements: z.array(z.object({ text: chu(5000), isTrue: z.boolean() })).max(20).optional(),
  correctAnswer: chu(5000).optional(),
  alternativeAnswers: z.array(chu(5000)).max(50).optional(),
  coMedia: z.boolean().optional(),
});

export const goiGvdmSchema = z.union([
  z.object({ phienBan: z.literal(1), lop: z.object({ ten: chu(500), hocSinh: z.array(chu(500)).max(2000) }) }),
  z.object({
    phienBan: z.literal(1),
    de: z.object({ ten: chu(1000), cau: z.array(cauSchema).max(2000), boQua: z.number().int().min(0).max(100000) }),
  }),
]);
export type GoiGvdm = z.infer<typeof goiGvdmSchema>;
type LopGvdm = Extract<GoiGvdm, { lop: unknown }>['lop'];
type DeGvdm = Extract<GoiGvdm, { de: unknown }>['de'];

/** Bỏ thẻ HTML (trình soạn thảo bên GVĐM có thể để lại), giải mã vài thực thể thường gặp, gọn khoảng trắng. */
export function lamSach(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li)>/gi, '\n')
    .replace(/<\/?[a-z][a-z0-9]*\b[^<>]*>/gi, '') // chỉ thẻ thật: "x < 5 và y > 3" giữ nguyên
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Năm học theo ngày: từ tháng 8 tính sang năm học mới. */
export function namHocTheoNgay(ngay: Date): string {
  const y = ngay.getFullYear();
  return ngay.getMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

/** Lớp GVĐM chỉ có họ tên theo thứ tự: Mã HS tự sinh HS001, HS002… */
export function chuyenLop(lop: LopGvdm): { ten: string; hocSinh: HocSinhMoi[] } {
  const ten = lamSach(lop.ten).slice(0, 50);
  const hoTen = lop.hocSinh.map((s) => lamSach(s).replace(/\s+/g, ' ').slice(0, 100)).filter(Boolean);
  return { ten, hocSinh: hoTen.map((ho_ten, i) => ({ ma_hs: 'HS' + String(i + 1).padStart(3, '0'), ho_ten })) };
}

export interface KetQuaDe {
  ten: string;
  noiDung: { nhom: { ngu_lieu: null; cau: Record<string, unknown>[] }[] };
  /** Số câu theo tên dạng câu (để hiện cho giáo viên). */
  soCau: Record<string, number>;
  tongDiem: number;
  boQua: { lyDo: string; so: number }[];
  /** Số câu bên GVĐM có ảnh/âm thanh: chỉ chuyển phần chữ. */
  coMedia: number;
}

/** Dạng câu GVĐM không dạng nào bên này nhận. */
const TEN_DANG_GVDM: Record<string, string> = { multiple: 'Nhiều đáp án đúng' };

export function chuyenDe(de: DeGvdm): KetQuaDe {
  const cau: Record<string, unknown>[] = [];
  const soCau: Record<string, number> = {};
  const boQua = new Map<string, number>();
  const bo = (lyDo: string, so = 1) => boQua.set(lyDo, (boQua.get(lyDo) ?? 0) + so);
  let tongDiem = 0;
  let coMedia = 0;
  if (de.boQua > 0) bo('Dạng câu chưa có (Sắp xếp, Nối ý, Chọn từ…)', de.boQua);

  for (const goc of de.cau) {
    if (cau.length >= GOI_TOI_DA_CAU) {
      bo(`Quá ${GOI_TOI_DA_CAU} câu một đề`);
      continue;
    }
    const c: CauGvdm = {
      type: goc.type,
      question: lamSach(goc.question),
      answers: goc.answers?.map((a) => ({ text: lamSach(a.text), isCorrect: a.isCorrect })),
      statements: goc.statements?.map((s) => ({ text: lamSach(s.text), isTrue: s.isTrue })),
      correctAnswer: goc.correctAnswer === undefined ? undefined : lamSach(goc.correctAnswer),
      alternativeAnswers: goc.alternativeAnswers?.map(lamSach),
    };
    if (!c.question) {
      bo('Câu không có chữ (chỉ có ảnh/âm thanh)');
      continue;
    }
    let dang: DangCauNhap | undefined;
    let kq: ReturnType<DangCauNhap['tuGvdm']> = null;
    for (const d of dangCauNhap) {
      kq = d.tuGvdm(c);
      if (kq) {
        dang = d;
        break;
      }
    }
    if (!dang || !kq) {
      bo(`Dạng ${TEN_DANG_GVDM[c.type] ?? c.type} chưa có`);
      continue;
    }
    if ('lyDo' in kq) {
      bo(kq.lyDo);
      continue;
    }
    if (goc.coMedia) coMedia++;
    cau.push({ id: `q${cau.length + 1}`, type: dang.id, v: dang.version, diem: dang.diem, ...kq.src });
    soCau[dang.ten] = (soCau[dang.ten] ?? 0) + 1;
    tongDiem += dang.diem;
  }

  return {
    ten: lamSach(de.ten).slice(0, 200),
    noiDung: { nhom: [{ ngu_lieu: null, cau }] },
    soCau,
    tongDiem: Math.round(tongDiem * 100) / 100,
    boQua: [...boQua].map(([lyDo, so]) => ({ lyDo, so })),
    coMedia,
  };
}
