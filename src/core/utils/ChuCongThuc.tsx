// Hiện chữ của đề có xen công thức: công thức dựng thành phần tử MathML (React tự đặt đúng không gian tên trong <math>).
// Hình (`img`, địa chỉ đã kiểm trong congThuc.ts) hiện thành một khối riêng, co theo bề ngang màn hình.
import { createContext, createElement, useContext, type ReactNode } from 'react';
import { tachCongThuc, type DoanChu, type NutToan } from './congThuc';

const KIEU_ANH = { display: 'block', maxWidth: '100%', height: 'auto', margin: '6px 0' } as const;

/**
 * Địa chỉ xem được của hình chưa tải lên (`tam:…`). Chỉ trang soạn đề cấp; trang khác (học sinh) không có nên hình tạm
 * không bao giờ hiện ở đó.
 */
export const AnhTamCtx = createContext<(src: string) => string | undefined>(() => undefined);

/** `veAnh`: bọc thêm quanh mỗi hình (trang soạn đề gắn nút sửa). */
export function ChuCongThuc({ chu, veAnh }: { chu: string; veAnh?: (n: NutToan, anh: ReactNode, k: number) => ReactNode }) {
  const tam = useContext(AnhTamCtx);
  const ve = (n: DoanChu, k: number): ReactNode => {
    if (typeof n === 'string') return n;
    if (n.ten === 'img') {
      const src = n.tt.src.startsWith('tam:') ? tam(n.tt.src) : n.tt.src;
      const anh = src ? (
        <img src={src} width={n.tt.width} height={n.tt.height} alt="Hình" draggable={false} style={KIEU_ANH} />
      ) : (
        <span style={{ ...KIEU_ANH, display: 'inline-block', width: +n.tt.width || 120, height: +n.tt.height || 80, background: '#eceff1' }} />
      );
      return <span key={k}>{veAnh ? veAnh(n, anh, k) : anh}</span>;
    }
    return createElement(n.ten, { key: k, ...n.tt }, ...n.con.map(ve));
  };
  const d = tachCongThuc(chu);
  return typeof d[0] === 'string' && d.length === 1 ? d[0] : <>{d.map(ve)}</>;
}
