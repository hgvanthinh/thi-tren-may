// Vào phòng: mã phòng → tìm và chọn tên → bàn phím mã cá nhân 4 số (bám bản mẫu).
import { useEffect, useState, type ReactNode } from 'react';
import { cauLoi, LoiApp } from '../../../core/utils/loi';
import { layDanhSach, vaoPhong, type DanhSachPhong, type KetQuaVao } from '../../../features/lam-bai';
import { maMay } from '../../../features/bao-mat';

const LOI_VAO = { MAT_MANG: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.' };

type Buoc = { b: 'ma' } | { b: 'ten'; ds: DanhSachPhong } | { b: 'pin'; ds: DanhSachPhong; hs: { id: string; hoTen: string } };

export function VaoThi({ onVao, onDaNop }: { onVao(kq: KetQuaVao): void; onDaNop(bienNhan: string): void }) {
  const [maPhong, setMaPhong] = useState('');
  const [buoc, setBuoc] = useState<Buoc>({ b: 'ma' });
  const [loc, setLoc] = useState('');
  const [pin, setPin] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  const timPhong = async () => {
    setDangGui(true);
    setLoi('');
    try {
      setBuoc({ b: 'ten', ds: await layDanhSach(maPhong) });
    } catch (e) {
      setLoi(cauLoi(e, LOI_VAO));
    }
    setDangGui(false);
  };

  const guiPin = async (ma: string) => {
    if (buoc.b !== 'pin') return;
    setDangGui(true);
    setLoi('');
    try {
      onVao(await vaoPhong(maPhong, buoc.hs.id, ma, maMay()));
    } catch (e) {
      setPin('');
      if (e instanceof LoiApp && e.ma === 'DA_NOP' && typeof e.them.bienNhan === 'string') return onDaNop(e.them.bienNhan);
      setLoi(cauLoi(e, LOI_VAO) + (e instanceof LoiApp && typeof e.them.conLai === 'number' ? ` Còn ${e.them.conLai} lần thử.` : ''));
    }
    setDangGui(false);
  };

  const bam = (k: string) => {
    if (dangGui) return;
    if (k === '←') return setPin((p) => p.slice(0, -1));
    if (!/^\d$/.test(k) || pin.length >= 4) return;
    const moi = pin + k;
    setPin(moi);
    if (moi.length === 4) guiPin(moi);
  };
  useEffect(() => {
    if (buoc.b !== 'pin') return;
    const phim = (e: KeyboardEvent) => bam(e.key === 'Backspace' ? '←' : e.key);
    addEventListener('keydown', phim);
    return () => removeEventListener('keydown', phim);
  });

  if (buoc.b === 'ma')
    return (
      <KhungVao buoc="ma">
        <div className="card narrow">
          <label className="nhan" htmlFor="ma-phong">Mã phòng</label>
          <p className="sub">Nhập mã 6 số thầy cô đọc hoặc ghi trên bảng.</p>
          <input
            id="ma-phong"
            className="codein"
            inputMode="numeric"
            maxLength={6}
            value={maPhong}
            autoFocus
            aria-label="Mã phòng"
            onChange={(e) => setMaPhong(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && maPhong.length === 6 && timPhong()}
            style={{ marginTop: 14 }}
          />
          {loi && <p className="err">{loi}</p>}
          <button type="button" className="btn p" style={{ width: '100%', marginTop: 14 }} disabled={maPhong.length !== 6 || dangGui} onClick={timPhong}>
            {dangGui ? 'Đang tìm…' : 'Tiếp tục'}
          </button>
        </div>
      </KhungVao>
    );

  if (buoc.b === 'ten') {
    const ds = buoc.ds.hocSinh.filter((h) => h.hoTen.toLowerCase().includes(loc.trim().toLowerCase()));
    return (
      <KhungVao buoc="ten">
        <div className="card" style={{ maxWidth: 820, margin: '16px auto' }}>
          <h1>Chọn tên em</h1>
          <p className="sub">{buoc.ds.tenCa} · {buoc.ds.thoiLuongPhut} phút</p>
          <input className="inp" style={{ width: '100%', marginTop: 12 }} placeholder="Gõ vài chữ trong tên để tìm" value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Tìm tên" />
          <div className="names">
            {ds.map((h) => (
              <button type="button" key={h.id} disabled={h.dangThi && localStorage.getItem('tm-ten:' + maPhong) !== h.id} onClick={() => {
                localStorage.setItem('tm-ten:' + maPhong, h.id);
                setPin('');
                setLoi('');
                setBuoc({ b: 'pin', ds: buoc.ds, hs: h });
              }}>
                {h.hoTen}
                {h.dangThi && <small>đang thi ở máy khác</small>}
              </button>
            ))}
            {ds.length === 0 && <p className="sub">Không thấy tên. Báo thầy cô nhé.</p>}
          </div>
          <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setBuoc({ b: 'ma' })}>Đổi mã phòng</button>
        </div>
      </KhungVao>
    );
  }

  return (
    <KhungVao buoc="pin">
      <div className="card narrow" style={{ textAlign: 'center' }}>
        <h1>{buoc.hs.hoTen}</h1>
        <p className="sub">Nhập mã cá nhân 4 số của em</p>
        <div className="pins" aria-label={`Đã nhập ${pin.length} số`}>
          {[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'f' : ''} />)}
        </div>
        {loi && <p className="err">{loi}</p>}
        <div className="keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((k, i) =>
            k ? <button type="button" key={i} onClick={() => bam(k)} disabled={dangGui} aria-label={k === '←' ? 'Xoá' : k}>{k}</button> : <span key={i} />,
          )}
        </div>
        <button type="button" className="btn" style={{ marginTop: 14 }} onClick={() => setBuoc({ b: 'ten', ds: buoc.ds })}>Không phải tên em</button>
      </div>
    </KhungVao>
  );
}

const CAC_BUOC = [
  ['ma', 'Mã phòng'],
  ['ten', 'Chọn tên'],
  ['pin', 'Mã cá nhân'],
] as const;

/** Tiêu đề trắng trên nền tím (như trang chủ GVĐM) và dải ba bước, bước đang làm sáng lên. */
function KhungVao({ buoc, children }: { buoc: Buoc['b']; children: ReactNode }) {
  const dangO = CAC_BUOC.findIndex(([k]) => k === buoc);
  return (
    <>
      <div className="hero">
        <h1>Vào phòng thi</h1>
        <p>Nhập mã phòng, chọn tên rồi nhập mã cá nhân 4 số.</p>
      </div>
      <ol className="buoc">
        {CAC_BUOC.map(([k, ten], i) => (
          <li key={k} className={i === dangO ? 'on' : i < dangO ? 'xong' : ''} aria-current={i === dangO ? 'step' : undefined}>
            <i>{i < dangO ? '✓' : i + 1}</i>
            {ten}
          </li>
        ))}
      </ol>
      {children}
    </>
  );
}
