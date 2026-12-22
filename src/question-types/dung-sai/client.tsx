import type { DangCauClient } from '../_contract/types';
import { shared, type Pub, type Ans } from './shared';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';
import { nhanIn } from '../_contract/inBai';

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
  InBai: ({ pub, ans }) => (
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <tbody>
        {pub.y.map((y, i) => (
          <tr key={y.goc}>
            <td style={{ padding: '2px 0', verticalAlign: 'top' }}>
              <b>{'abcd'[i]})</b> <ChuCongThuc chu={y.text} />
            </td>
            {([true, false] as const).map((v) => (
              <td key={String(v)} style={{ width: 64, textAlign: 'center', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                <span style={nhanIn(ans?.chon[y.goc] === v)}>{v ? 'Đúng' : 'Sai'}</span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
};
