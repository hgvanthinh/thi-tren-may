// Vào phòng: mã phòng → tìm và chọn tên → bàn phím mã cá nhân 4 số (bám bản mẫu).
import { useEffect, useState } from 'react';
import { cauLoi, LoiApp } from '../../../dung-chung/loi';
import { layDanhSach, vaoPhong, type DanhSachPhong, type KetQuaVao } from '../../../modules/lam-bai';
import { maMay } from '../../../modules/bao-mat';

const LOI_VAO = { MAT_MANG: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.' };

type Buoc = { b: 'ma' } | { b: 'ten'; ds: DanhSachPhong } | { b: 'pin'; ds: DanhSachPhong; hs: { id: string; ho_ten: string } };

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
      if (e instanceof LoiApp && e.ma === 'DA_NOP' && typeof e.them.bien_nhan === 'string') return onDaNop(e.them.bien_nhan);
      setLoi(cauLoi(e, LOI_VAO) + (e instanceof LoiApp && typeof e.them.con_lai === 'number' ? ` Còn ${e.them.con_lai} lần thử.` : ''));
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
      <div className="card narrow">
        <h1>Vào phòng thi</h1>
        <p className="sub">Nhập mã phòng thầy cô đọc (6 số).</p>
        <input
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
    );

  if (buoc.b === 'ten') {
    const ds = buoc.ds.hoc_sinh.filter((h) => h.ho_ten.toLowerCase().includes(loc.trim().toLowerCase()));
    return (
      <div className="card" style={{ maxWidth: 820, margin: '16px auto' }}>
        <h1>Chọn tên em</h1>
        <p className="sub">{buoc.ds.ten_ca} · {buoc.ds.thoi_luong_phut} phút</p>
        <input className="inp" style={{ width: '100%', marginTop: 12 }} placeholder="Gõ vài chữ trong tên để tìm" value={loc} onChange={(e) => setLoc(e.target.value)} aria-label="Tìm tên" />
        <div className="names">
          {ds.map((h) => (
            <button type="button" key={h.id} disabled={h.dang_thi && localStorage.getItem('tm-ten:' + maPhong) !== h.id} onClick={() => {
              localStorage.setItem('tm-ten:' + maPhong, h.id);
              setPin('');
              setLoi('');
              setBuoc({ b: 'pin', ds: buoc.ds, hs: h });
            }}>
              {h.ho_ten}
              {h.dang_thi && <small>đang thi ở máy khác</small>}
            </button>
          ))}
          {ds.length === 0 && <p className="sub">Không thấy tên. Báo thầy cô nhé.</p>}
        </div>
        <button type="button" className="btn" style={{ marginTop: 12 }} onClick={() => setBuoc({ b: 'ma' })}>Đổi mã phòng</button>
      </div>
    );
  }

  return (
    <div className="card narrow" style={{ textAlign: 'center' }}>
      <h1>{buoc.hs.ho_ten}</h1>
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
  );
}
