import type { DangCauClient } from '../_contract/types';
import { shared, type Pub, type Ans } from './shared';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';

const daChon = (a: Ans | undefined) => (a ? a.chon.filter((x) => x !== null).length : 0);

export const client: DangCauClient<Pub, Ans> = {
  ...shared,
  isAnswered: (a) => daChon(a) === 4,
  isPartial: (a) => daChon(a) > 0 && daChon(a) < 4,
  HienThi: ({ pub, ans, onChange, khoa }) => {
    const chon = ans?.chon ?? [null, null, null, null];
    const dat = (i: number, v: boolean) => onChange({ chon: chon.map((x, j) => (j === i ? v : x)) });
    return (
      <div>
        {pub.y.map((y, i) => (
          <div className="tf" key={y.goc}>
            <span>
              <b>{'abcd'[i]})</b> <ChuCongThuc chu={y.text} />
            </span>
            <div className="row">
              {([true, false] as const).map((v) => (
                <button key={String(v)} type="button" disabled={khoa} className={'btn' + (chon[y.goc] === v ? ' on' : '')} aria-pressed={chon[y.goc] === v} onClick={() => dat(y.goc, v)}>
                  {v ? 'Đúng' : 'Sai'}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  },
};
