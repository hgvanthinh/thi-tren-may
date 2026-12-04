// Thành phần giao diện dùng chung: hộp xác nhận (thay confirm() trình duyệt) và thông báo nổi.
import { useEffect, useState, type ReactNode } from 'react';

interface HopXacNhanProps {
  tieuDe: string;
  children?: ReactNode;
  nutDongY: string;
  dangLam?: boolean;
  onDongY(): void;
  onHuy(): void;
}

export function HopXacNhan({ tieuDe, children, nutDongY, dangLam, onDongY, onHuy }: HopXacNhanProps) {
  useEffect(() => {
    const phim = (e: KeyboardEvent) => e.key === 'Escape' && onHuy();
    addEventListener('keydown', phim);
    return () => removeEventListener('keydown', phim);
  }, [onHuy]);
  return (
    <div className="modal on" role="dialog" aria-modal="true" aria-label={tieuDe}>
      <div className="card">
        <h3>{tieuDe}</h3>
        {children}
        <div className="row" style={{ marginTop: 16, justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={onHuy} disabled={dangLam}>
            Huỷ
          </button>
          <button type="button" className="btn p" onClick={onDongY} disabled={dangLam} autoFocus>
            {dangLam ? 'Đang làm…' : nutDongY}
          </button>
        </div>
      </div>
    </div>
  );
}

let datToast: ((s: string) => void) | null = null;
export function baoNhanh(s: string) {
  datToast?.(s);
}

export function Toast() {
  const [chu, setChu] = useState('');
  useEffect(() => {
    datToast = setChu;
    return () => {
      datToast = null;
    };
  }, []);
  useEffect(() => {
    if (!chu) return;
    const t = setTimeout(() => setChu(''), 3500);
    return () => clearTimeout(t);
  }, [chu]);
  return (
    <div className={'toast' + (chu ? ' on' : '')} role="status" aria-live="polite">
      {chu}
    </div>
  );
}

export function TrangThaiTai({ dangTai, loi, trong, children }: { dangTai: boolean; loi?: string; trong?: string | false; children: ReactNode }) {
  if (dangTai) return <p className="sub">Đang tải…</p>;
  if (loi) return <p className="err">{loi}</p>;
  if (trong) return <p className="sub">{trong}</p>;
  return <>{children}</>;
}
