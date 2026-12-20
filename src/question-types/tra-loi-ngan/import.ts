// Chuyển câu từ nguồn ngoài sang câu nguồn trả lời ngắn (khuôn ở server.ts: de, dap_an ≥ 1).
import type { DangCauNhap } from '../_contract/types';

import { DO_DAI_TRA_LOI_NGAN } from '../../core/constants/hangSo';

export const nhap: DangCauNhap = {
  id: 'tra-loi-ngan',
  version: 1,
  ten: 'Trả lời ngắn',
  diem: 0.5,
  tuGvdm(c) {
    if (c.type !== 'short_answer') return null;
    const chinh = c.correctAnswer ?? '';
    if (!chinh) return { lyDo: 'Trả lời ngắn không có đáp án' };
    if (chinh.length > DO_DAI_TRA_LOI_NGAN) return { lyDo: `Đáp án dài quá ${DO_DAI_TRA_LOI_NGAN} ký tự` };
    // Đáp án phụ quá dài thì học sinh không gõ vừa ô: bỏ, giữ đáp án chính.
    const phu = (c.alternativeAnswers ?? []).filter((s) => s && s.length <= DO_DAI_TRA_LOI_NGAN);
    return { src: { de: c.question, dap_an: [...new Set([chinh, ...phu])] } };
  },
  tuWord(k) {
    // File giaoviendoimoi.com ghi đáp án trả lời ngắn thành một dòng "A. CPU" dưới câu: một phương án duy nhất là đáp án.
    if (k.pa.length > 1) return null;
    const da = [...new Set((k.dapAn ?? k.pa[0]?.chu ?? '').split(/\s*(?:\/|;|\||hoặc)\s*/iu).map((s) => s.trim().replace(/[.,]+$/, '')).filter(Boolean))];
    const dai = da.some((d) => d.length > DO_DAI_TRA_LOI_NGAN);
    return {
      src: { de: k.de, dap_an: da.length ? da : [''] },
      canhBao: !da.length ? 'chưa tìm thấy đáp án' : dai ? `có đáp án dài quá ${DO_DAI_TRA_LOI_NGAN} ký tự` : undefined,
    };
  },
  vanBan(src) {
    const dapAn = ((src as { dap_an?: string[] }).dap_an ?? []).join(' / ');
    return { dong: [{ chu: 'Trả lời: ……………………', dapAn: dapAn || undefined }], dapAn };
  },
};
