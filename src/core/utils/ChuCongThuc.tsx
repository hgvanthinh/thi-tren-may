// Hiện chữ của đề có xen công thức: công thức dựng thành phần tử MathML (React tự đặt đúng không gian tên trong <math>).
import { createElement, type ReactNode } from 'react';
import { tachCongThuc, type DoanChu } from './congThuc';

const ve = (n: DoanChu, k: number): ReactNode => (typeof n === 'string' ? n : createElement(n.ten, { key: k, ...n.tt }, ...n.con.map(ve)));

export function ChuCongThuc({ chu }: { chu: string }) {
  const d = tachCongThuc(chu);
  return typeof d[0] === 'string' && d.length === 1 ? d[0] : <>{d.map(ve)}</>;
}
