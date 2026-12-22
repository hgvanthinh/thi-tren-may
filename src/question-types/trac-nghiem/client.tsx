import type { DangCauClient } from '../_contract/types';
import { shared, type Pub, type Ans } from './shared';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';
import { cotIn, nhanIn } from '../_contract/inBai';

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
  InBai: ({ pub, ans }) => (
    <div style={{ display: 'grid', gridTemplateColumns: cotIn(pub.phuong_an.map((p) => p.text)), columnGap: 8, rowGap: 2 }}>
      {pub.phuong_an.map((pa, i) => (
        <div key={pa.goc}>
          <span style={nhanIn(ans?.chon === pa.goc)}>{'ABCDEF'[i]}</span>. <ChuCongThuc chu={pa.text} />
        </div>
      ))}
    </div>
  ),
};
