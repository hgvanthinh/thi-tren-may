// Ô chữ trong trang soạn đề: trông như chữ trên văn bản, tự giãn theo nội dung, hiện viền mờ khi rê chuột hoặc bấm vào.
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { coCongThuc, theAnh, type NutToan } from '../../core/utils/congThuc';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';

const KHOI_CT = /<math\b[\s\S]*?<\/math>|<img\b[^<>]*>/g;
/** Ô có công thức/hình: khi sửa, mỗi công thức hiện thành ⟦CT1⟧, mỗi hình ⟦Hình2⟧… (không lộ mã); xoá ký hiệu là xoá công thức/hình. */
const anCongThuc = (v: string) => {
  const ds: string[] = [];
  return { chu: v.replace(KHOI_CT, (m) => `⟦${m.startsWith('<img') ? 'Hình' : 'CT'}${ds.push(m)}⟧`), ds };
};
const hienCongThuc = (chu: string, ds: string[]) => chu.replace(/⟦(?:CT|Hình)(\d+)⟧/g, (t, n: string) => ds[+n - 1] ?? t);

/**
 * Chèn thẻ hình vào chữ của ô: `tu`, `den` là vị trí con trỏ trong ô lúc dán (tính theo chữ đã che công thức thành ⟦CT1⟧).
 * Trong lúc tải hình mà chữ đã đổi (`hienTai` khác `goc`) thì thêm hình vào cuối cho khỏi chèn sai chỗ.
 */
export function chenAnh(goc: string, tu: number, den: number, the: string, hienTai = goc): string {
  if (hienTai !== goc) return `${hienTai}\n${the}`.trim();
  const { chu, ds } = coCongThuc(goc) ? anCongThuc(goc) : { chu: goc, ds: [] };
  return hienCongThuc(chu.slice(0, tu) + the + chu.slice(den), ds);
}

/** Đổi cỡ hiện của hình theo tỉ lệ `ti` (bề ngang 40..900 px); thẻ không ghi cỡ thì giữ nguyên. */
export function doiCoAnh(n: Pick<NutToan, 'tt'>, ti: number): string {
  const [w, h] = [Number(n.tt.width), Number(n.tt.height)];
  if (!w || !h) return theAnh(n.tt.src);
  const moi = Math.min(900, Math.max(40, w * ti));
  return theAnh(n.tt.src, moi, (h * moi) / w);
}

/**
 * Việc với hình, trang soạn đề cấp (cần MUI, kho hình trên máy, nên không đặt ở đây). Lỗi thì tự báo và trả null.
 * - `them`: hình dán/chọn → thẻ `<img>` để chèn.  - `cat`: mở khung cắt hình của thẻ → thẻ mới.
 * Ô có `anh` nhận hình dán bằng Ctrl+V và hiện nút sửa ở góc mỗi hình khi có các việc này.
 */
export const SuaAnhCtx = createContext<{ them(f: Blob): Promise<string | null>; cat(the: string): Promise<string | null> } | null>(null);

/** Nút tròn nhỏ ở góc hình; không làm ô chữ chuyển sang chế độ gõ. */
function NutGoc(p: { chu: string; nhan: string; onClick(): void; tat?: boolean }) {
  return (
    <button
      type="button"
      title={p.nhan}
      aria-label={p.nhan}
      disabled={p.tat}
      onMouseDown={(e) => e.preventDefault()}
      onFocus={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        p.onClick();
      }}
      style={{ width: 28, height: 28, padding: 0, borderRadius: 14, border: '1px solid #b0bec5', background: '#fff', cursor: p.tat ? 'not-allowed' : 'pointer', font: '600 0.9rem system-ui, sans-serif', opacity: p.tat ? 0.4 : 1, boxShadow: '0 1px 3px rgba(0,0,0,.2)' }}
    >
      {p.chu}
    </button>
  );
}

/** Khung quanh một hình trong ô chữ: rê chuột vào thì hiện nút thu nhỏ, phóng to, cắt, xoá ở góc trên bên phải. */
function KhungAnh(p: { n: NutToan; children: ReactNode; doi(moi: string): void; cat(): void }) {
  const [ro, setRo] = useState(false);
  const coCo = !!(Number(p.n.tt.width) && Number(p.n.tt.height));
  return (
    <span style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', outline: ro ? '2px solid #90caf9' : 'none' }} onMouseEnter={() => setRo(true)} onMouseLeave={() => setRo(false)}>
      {p.children}
      <span style={{ position: 'absolute', top: 10, right: 4, display: ro ? 'flex' : 'none', gap: 4 }}>
        <NutGoc chu="−" nhan="Thu nhỏ hình" tat={!coCo} onClick={() => p.doi(doiCoAnh(p.n, 0.8))} />
        <NutGoc chu="+" nhan="Phóng to hình" tat={!coCo} onClick={() => p.doi(doiCoAnh(p.n, 1.25))} />
        <NutGoc chu="✂" nhan="Cắt hình" onClick={p.cat} />
        <NutGoc chu="🗑" nhan="Xoá hình" onClick={() => p.doi('')} />
      </span>
    </span>
  );
}

export function TruongChu(p: {
  value: string;
  onChange(v: string): void;
  placeholder: string;
  nhan?: string;
  /** Nhãn in đậm đứng liền đầu dòng thứ nhất ("Câu 1:"), không sửa được. */
  dau?: string;
  style?: CSSProperties;
  /** Cho dán hình (Ctrl+V) vào ô này. */
  anh?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const suaAnh = useContext(SuaAnhCtx);
  // Tải hình mất vài giây: lúc xong phải ghi vào nội dung mới nhất, không phải nội dung lúc bấm dán.
  const moiNhat = useRef(p);
  useLayoutEffect(() => {
    moiNhat.current = p;
  });
  const refDau = useRef<HTMLElement>(null);
  const [ro, setRo] = useState(false);
  const [lay, setLay] = useState(false);
  const coCT = coCongThuc(p.value);
  const xem = coCT && !lay;
  const { chu, ds } = coCT ? anCongThuc(p.value) : { chu: p.value, ds: [] };
  useEffect(() => {
    if (lay) ref.current?.focus();
  }, [lay]);
  const gian = () => {
    const e = ref.current;
    if (!e) return;
    e.style.textIndent = refDau.current ? `${refDau.current.offsetWidth + 5}px` : '';
    e.style.height = 'auto';
    e.style.height = e.scrollHeight + 'px';
  };
  useLayoutEffect(gian, [p.value, p.dau, xem]);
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
      value={chu}
      placeholder={p.placeholder}
      aria-label={p.nhan ?? p.placeholder}
      onChange={(e) => p.onChange(coCT ? hienCongThuc(e.target.value, ds) : e.target.value)}
      onPaste={(e) => {
        // Chỉ khi dán đúng một hình: chép chữ từ Word cũng kèm ảnh chụp đoạn chữ, khi đó dán chữ như thường.
        const tep = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
        if (!p.anh || !suaAnh || !tep || e.clipboardData.getData('text/plain').trim()) return;
        e.preventDefault();
        const [goc, tu, den] = [p.value, e.currentTarget.selectionStart, e.currentTarget.selectionEnd];
        void suaAnh.them(tep).then((the) => {
          if (the) moiNhat.current.onChange(chenAnh(goc, tu, den, the, moiNhat.current.value));
        });
      }}
      onMouseEnter={() => setRo(true)}
      onMouseLeave={() => setRo(false)}
      onFocus={() => setLay(true)}
      onBlur={() => setLay(false)}
      style={{
        display: xem ? 'none' : 'block',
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
  // Luôn bọc một lớp: ô có/không có công thức đổi qua lại khi đang gõ thì ô chữ không bị dựng lại (mất con trỏ).
  return (
    <div style={{ position: 'relative', width: '100%', minWidth: 0 }}>
      {xem ? (
        // Chưa bấm vào: hiện công thức đã vẽ, bấm vào thì sửa.
        <div
          role="textbox"
          tabIndex={0}
          aria-label={p.nhan ?? p.placeholder}
          onClick={() => setLay(true)}
          onFocus={() => setLay(true)}
          onMouseEnter={() => setRo(true)}
          onMouseLeave={() => setRo(false)}
          style={{ padding: '1px 4px', whiteSpace: 'pre-wrap', cursor: 'text', borderBottom: `1px ${ro ? 'dashed #90a4ae' : 'solid transparent'}`, ...p.style }}
        >
          {p.dau && <b>{p.dau} </b>}
          <ChuCongThuc
            chu={p.value}
            veAnh={
              p.anh && suaAnh
                ? (n, anh) => {
                    // Thay đúng thẻ hình này trong nội dung mới nhất (xoá: thay bằng chuỗi rỗng).
                    const doi = (moi: string) => {
                      const { value, onChange } = moiNhat.current;
                      onChange(value.replace(n.goc!, moi).replace(/\n{3,}/g, '\n\n').trim());
                    };
                    return (
                      <KhungAnh n={n} doi={doi} cat={() => void suaAnh.cat(n.goc!).then((moi) => moi && doi(moi))}>
                        {anh}
                      </KhungAnh>
                    );
                  }
                : undefined
            }
          />
        </div>
      ) : (
        p.dau && <b ref={refDau} style={{ position: 'absolute', left: 4, top: 1, whiteSpace: 'nowrap', pointerEvents: 'none' }}>{p.dau}</b>
      )}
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
