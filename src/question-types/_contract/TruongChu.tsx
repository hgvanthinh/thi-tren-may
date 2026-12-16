// Ô chữ trong trang soạn đề: trông như chữ trên văn bản, tự giãn theo nội dung, hiện viền mờ khi rê chuột hoặc bấm vào.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

export function TruongChu(p: {
  value: string;
  onChange(v: string): void;
  placeholder: string;
  nhan?: string;
  /** Nhãn in đậm đứng liền đầu dòng thứ nhất ("Câu 1:"), không sửa được. */
  dau?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const refDau = useRef<HTMLElement>(null);
  const [ro, setRo] = useState(false);
  const [lay, setLay] = useState(false);
  const gian = () => {
    const e = ref.current;
    if (!e) return;
    e.style.textIndent = refDau.current ? `${refDau.current.offsetWidth + 5}px` : '';
    e.style.height = 'auto';
    e.style.height = e.scrollHeight + 'px';
  };
  useLayoutEffect(gian, [p.value, p.dau]);
  // Ô đổi bề ngang (đổi số cột, thu cửa sổ) thì chữ xuống dòng khác đi: đo lại chiều cao.
  useLayoutEffect(() => {
    let ngang = 0;
    const theoDoi = new ResizeObserver(([e]) => {
      if (Math.abs(e.contentRect.width - ngang) < 1) return;
      ngang = e.contentRect.width;
      gian();
    });
    theoDoi.observe(ref.current!);
    return () => theoDoi.disconnect();
  }, []);
  const o = (
    <textarea
      ref={ref}
      rows={1}
      value={p.value}
      placeholder={p.placeholder}
      aria-label={p.nhan ?? p.placeholder}
      onChange={(e) => p.onChange(e.target.value)}
      onMouseEnter={() => setRo(true)}
      onMouseLeave={() => setRo(false)}
      onFocus={() => setLay(true)}
      onBlur={() => setLay(false)}
      style={{
        display: 'block',
        font: 'inherit',
        color: 'inherit',
        lineHeight: 'inherit',
        width: '100%',
        resize: 'none',
        overflow: 'hidden',
        padding: '1px 4px',
        background: lay ? '#f5f9ff' : 'transparent',
        border: 'none',
        borderBottom: `1px ${lay ? 'solid #1976d2' : ro ? 'dashed #90a4ae' : 'solid transparent'}`,
        outline: 'none',
        ...p.style,
      }}
    />
  );
  if (!p.dau) return o;
  return (
    <div style={{ position: 'relative' }}>
      <b ref={refDau} style={{ position: 'absolute', left: 4, top: 1, whiteSpace: 'nowrap', pointerEvents: 'none' }}>{p.dau}</b>
      {o}
    </div>
  );
}

/** Nút nhỏ trong khối soạn câu. */
export function NutNho(p: { chu: string; nhan: string; onClick(): void; bat?: boolean; mau?: string; tat?: boolean }) {
  return (
    <button
      type="button"
      title={p.nhan}
      aria-label={p.nhan}
      aria-pressed={p.bat}
      disabled={p.tat}
      onClick={p.onClick}
      style={{
        flexShrink: 0,
        minWidth: 32,
        minHeight: 32,
        padding: '2px 8px',
        borderRadius: 16,
        border: `1px solid ${p.bat ? (p.mau ?? '#2e7d32') : '#b0bec5'}`,
        background: p.bat ? (p.mau ?? '#2e7d32') : '#fff',
        color: p.bat ? '#fff' : '#455a64',
        cursor: p.tat ? 'not-allowed' : 'pointer',
        font: '600 0.85rem system-ui, sans-serif',
        opacity: p.tat ? 0.4 : 1,
      }}
    >
      {p.chu}
    </button>
  );
}
