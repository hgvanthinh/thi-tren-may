// Chuyển câu từ nguồn ngoài sang câu nguồn đúng/sai (khuôn ở server.ts: de, đúng 4 ý, dung[4]).
import type { DangCauNhap } from '../_contract/types';
import { docDungSai } from '../_contract/word';

export const nhap: DangCauNhap = {
  id: 'dung-sai',
  version: 1,
  ten: 'Đúng/Sai',
  diem: 1,
  tuGvdm(c) {
    if (c.type !== 'true_false' || !c.statements) return null;
    if (c.statements.length !== 4) return { lyDo: 'Đúng/Sai không đủ đúng 4 ý' };
    if (c.statements.some((s) => !s.text)) return { lyDo: 'Có ý đúng/sai không có chữ' };
    return { src: { de: c.question, y: c.statements.map((s) => s.text), dung: c.statements.map((s) => s.isTrue) } };
  },
  tuWord(k) {
    if (k.pa.length === 0 || !k.pa.every((p) => /^[a-d]$/.test(p.nhan))) return null;
    if (k.pa.length !== 4) return { lyDo: 'Đúng/Sai cần đúng 4 ý a, b, c, d' };
    const khoa = docDungSai(k.dapAn);
    const tay = k.pa.map((p) => p.danhDau);
    const dungTay = tay.some(Boolean) && !tay.every(Boolean) ? tay : null; // tô cả 4 ý thì không phân biệt được
    const dung = k.pa.map((_, i) => khoa?.[i] ?? dungTay?.[i]);
    return {
      src: { de: k.de, y: k.pa.map((p) => p.chu), dung: dung.map((d) => d === true) },
      canhBao: dung.some((d) => d === undefined) ? 'chưa thấy đáp án đủ 4 ý, đang để "Sai"' : undefined,
    };
  },
  vanBan(src) {
    const s = src as { y?: string[]; dung?: boolean[] };
    return {
      dong: (s.y ?? []).map((t, i) => ({
        chu: `${'abcd'[i]}) ${t}`,
        dapAn: s.dung?.[i] === undefined ? undefined : s.dung[i] ? 'Đúng' : 'Sai',
      })),
      dapAn: (s.dung ?? []).map((d, i) => `${'abcd'[i]}) ${d ? 'Đúng' : 'Sai'}`).join('; '),
    };
  },
};
