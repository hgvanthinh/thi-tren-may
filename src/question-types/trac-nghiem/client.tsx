import type { DangCauClient } from '../_contract/types';
import { shared, type Pub, type Ans } from './shared';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';

export const client: DangCauClient<Pub, Ans> = {
  ...shared,
  isAnswered: (a) => a !== undefined,
  isPartial: () => false,
  HienThi: ({ pub, ans, onChange, khoa }) => (
    <div className="opts">
      {pub.phuong_an.map((pa, i) => (
        <button
          key={pa.goc}
          type="button"
          className={'opt' + (ans?.chon === pa.goc ? ' on' : '')}
          disabled={khoa}
          aria-pressed={ans?.chon === pa.goc}
          onClick={() => onChange({ chon: pa.goc })}
        >
          <b>{'ABCDEF'[i]}</b>
          <span><ChuCongThuc chu={pa.text} /></span>
        </button>
      ))}
    </div>
  ),
};
