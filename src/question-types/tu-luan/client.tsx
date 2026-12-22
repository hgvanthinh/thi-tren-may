import type { DangCauClient } from '../_contract/types';
import { GHI_CHU, shared, type Pub, type Ans } from './shared';

export const client: DangCauClient<Pub, Ans> = {
  ...shared,
  isAnswered: () => false,
  isPartial: () => false,
  HienThi: ({ pub }) => (
    <div className={'ngoai-may ' + pub.noi_lam}>
      <b>{GHI_CHU[pub.noi_lam]?.ngan}</b>
      <span>{GHI_CHU[pub.noi_lam]?.dai}</span>
    </div>
  ),
  InBai: ({ pub }) => <i>({GHI_CHU[pub.noi_lam]?.dai} Giáo viên chấm riêng.)</i>,
};
