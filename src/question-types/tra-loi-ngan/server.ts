import { z } from 'zod';
import type { DangCauServer } from '../_contract/types';
import { shared, answerSchema, chuanHoa, type Pub, type Ans } from './shared';

const sourceSchema = z.object({ de: z.string().min(1), dap_an: z.array(z.string().min(1)).min(1) });
type Src = z.infer<typeof sourceSchema>;
type Key = { dap_an: string[] };

export const server: DangCauServer<Src, Pub, Key, Ans> = {
  ...shared,
  sourceSchema,
  split: (src) => ({ pub: { de: src.de }, key: { dap_an: src.dap_an.map(chuanHoa) } }),
  grade: (ans, key, accepted) => {
    const p = answerSchema.safeParse(ans);
    if (!p.success) return { tiLe: 0 };
    const viet = chuanHoa(p.data.viet);
    // Chuẩn hoá lại đáp án: đề tạo trước khi thêm bước bỏ dấu câu cuối vẫn lưu đáp án kiểu cũ.
    const ok = viet !== '' && [...key.dap_an, ...accepted].map(chuanHoa).includes(viet);
    return { tiLe: ok ? 1 : 0, chiTiet: viet };
  },
};
