// Chuyển câu từ nguồn ngoài sang câu nguồn trắc nghiệm (khuôn ở server.ts: de, phuong_an 2..6, dung).
import type { DangCauNhap } from '../_contract/types';

export const nhap: DangCauNhap = {
  id: 'trac-nghiem',
  version: 1,
  ten: 'Trắc nghiệm',
  diem: 0.25,
  tuGvdm(c) {
    if (c.type !== 'multiple_choice' || !c.answers) return null;
    const pa = c.answers.map((a) => a.text);
    if (pa.length < 2 || pa.length > 6) return { lyDo: 'Trắc nghiệm phải có 2 đến 6 phương án' };
    if (pa.some((t) => !t)) return { lyDo: 'Có phương án không có chữ (chỉ có ảnh)' };
    const dung = c.answers.flatMap((a, i) => (a.isCorrect ? [i] : []));
    if (dung.length !== 1) return { lyDo: 'Trắc nghiệm không có đúng một đáp án đúng' };
    return { src: { de: c.question, phuong_an: pa, dung: dung[0] } };
  },
  vanBan(src) {
    const s = src as { phuong_an?: string[]; dung?: number };
    return {
      dong: (s.phuong_an ?? []).map((p, i) => ({ chu: `${'ABCDEF'[i]}. ${p}`, dapAn: i === s.dung ? 'Đúng' : undefined })),
      dapAn: 'ABCDEF'[s.dung ?? -1] ?? '',
    };
  },
};
