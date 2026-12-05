// Chuyển câu từ nguồn ngoài sang câu nguồn đúng/sai (khuôn ở server.ts: de, đúng 4 ý, dung[4]).
import type { DangCauNhap } from '../_contract/types';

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
};
