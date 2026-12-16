// Chuyển câu từ nguồn ngoài sang câu nguồn trắc nghiệm (khuôn ở server.ts: de, phuong_an 2..6, dung).
import type { DangCauNhap } from '../_contract/types';
import { docChuCai, docDungSai } from '../_contract/word';
import { cotPhuongAn } from '../_contract/trinhBay';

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
  tuWord(k) {
    if (k.pa.length < 2 || !/^[A-Fa-f]$/.test(k.pa[0].nhan)) return null;
    // a-d kèm đáp án Đ/S, hoặc tô từ 2 ý trở lên (trắc nghiệm chỉ có 1 đáp án): câu đúng/sai
    if (k.pa.length === 4 && k.pa.every((p) => /^[a-d]$/.test(p.nhan)) && (docDungSai(k.dapAn) || k.pa.filter((p) => p.danhDau).length >= 2)) return null;
    if (k.pa.length > 6) return { lyDo: 'Trắc nghiệm có hơn 6 phương án' };
    const tay = k.pa.flatMap((p, i) => (p.danhDau ? [i] : []));
    const khoa = docChuCai(k.dapAn, k.pa.length);
    const dung = khoa >= 0 ? khoa : tay.length === 1 ? tay[0] : -1;
    const canhBao =
      dung < 0 ? 'chưa tìm thấy đáp án đúng' : khoa >= 0 && tay.length === 1 && tay[0] !== khoa ? 'đáp án tô trong đề khác bảng đáp án (đang theo bảng đáp án)' : undefined;
    return { src: { de: k.de, phuong_an: k.pa.map((p) => p.chu), dung }, canhBao };
  },
  vanBan(src) {
    const s = src as { phuong_an?: string[]; dung?: number };
    return {
      dong: (s.phuong_an ?? []).map((p, i) => ({ chu: `${'ABCDEF'[i]}. ${p}`, dapAn: i === s.dung ? 'Đúng' : undefined })),
      dapAn: 'ABCDEF'[s.dung ?? -1] ?? '',
      cot: cotPhuongAn(s.phuong_an ?? []),
    };
  },
};
