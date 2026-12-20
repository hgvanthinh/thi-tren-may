import type { NguLieuDoc } from './schema';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';

export function HienThi({ nl }: { nl: NguLieuDoc }) {
  return <div className="passage"><ChuCongThuc chu={nl.text} /></div>;
}
