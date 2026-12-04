import type { DangCauClient } from '../_contract/types';
import { DO_DAI_TRA_LOI_NGAN } from '../../core/constants/hangSo';
import { shared, type Pub, type Ans } from './shared';

export const client: DangCauClient<Pub, Ans> = {
  ...shared,
  isAnswered: (a) => !!a && a.viet.trim() !== '',
  isPartial: () => false,
  // Ô gõ không kiểm soát giá trị từng phím để bộ gõ Unikey không mất chữ; chỉ báo khi rời ô hoặc gõ xong.
  HienThi: ({ ans, onChange, khoa }) => (
    <input
      className="short"
      defaultValue={ans?.viet ?? ''}
      maxLength={DO_DAI_TRA_LOI_NGAN}
      disabled={khoa}
      autoComplete="off"
      spellCheck={false}
      aria-label="Câu trả lời"
      placeholder="Gõ câu trả lời"
      onBlur={(e) => onChange({ viet: e.currentTarget.value })}
      onInput={(e) => onChange({ viet: e.currentTarget.value })}
    />
  ),
};
