import type { NguLieuDoc } from './schema';

export function HienThi({ nl }: { nl: NguLieuDoc }) {
  return <div className="passage">{nl.text}</div>;
}
