// Vào phòng: mở link ca thi (mã phòng nằm trong link) → nhập số báo danh → xác nhận đúng họ tên → nhập PIN ca → làm bài.
// Vào bằng địa chỉ /hs/ trơn thì có thêm bước nhập mã phòng 6 số.
import { useEffect, useState, type ReactNode } from 'react';
import { cauLoi, LoiApp } from '../../../core/utils/loi';
import { PIN_CA_DO_DAI } from '../../../core/constants/hangSo';
import { layHoTen, vaoPhong, type KetQuaSbd, type KetQuaVao } from '../../../features/lam-bai';
import { maMay } from '../../../features/bao-mat';

const LOI_VAO = { MAT_MANG: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.' };

type Buoc = { b: 'ma' } | { b: 'sbd' } | { b: 'xacnhan'; sbd: string; kq: KetQuaSbd } | { b: 'pin'; sbd: string; kq: KetQuaSbd };

/** Mã phòng trong link ca thi: /hs/#123456 hoặc /hs/?p=123456. */
function maPhongTuLink(): string {
  const m = /^#?\/?(\d{6})$/.exec(location.hash) ?? /[?&]p=(\d{6})(?:&|$)/.exec(location.search);
  return m?.[1] ?? '';
}

export function VaoThi({ onVao, onDaNop }: { onVao(kq: KetQuaVao): void; onDaNop(bienNhan: string): void }) {
  const tuLink = maPhongTuLink();
  const [maPhong, setMaPhong] = useState(tuLink);
  const [buoc, setBuoc] = useState<Buoc>({ b: tuLink ? 'sbd' : 'ma' });
  const [sbd, setSbd] = useState('');
  const [pin, setPin] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  const timSbd = async () => {
    const s = sbd.trim();
    setDangGui(true);
    setLoi('');
    try {
      setBuoc({ b: 'xacnhan', sbd: s, kq: await layHoTen(maPhong, s) });
    } catch (e) {
      setLoi(cauLoi(e, LOI_VAO));
      // Mã phòng sai/đã đóng: quay về bước nhập mã phòng thay vì kẹt ở ô số báo danh.
      if (e instanceof LoiApp && (e.ma === 'PHONG_KHONG_CO' || e.ma === 'HET_GIO')) setBuoc({ b: 'ma' });
    }
    setDangGui(false);
  };

  const guiPin = async (ma: string) => {
    if (buoc.b !== 'pin') return;
    setDangGui(true);
    setLoi('');
    try {
      onVao(await vaoPhong(maPhong, buoc.sbd, ma, maMay()));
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
    if (!/^\d$/.test(k) || pin.length >= PIN_CA_DO_DAI) return;
    const moi = pin + k;
    setPin(moi);
    if (moi.length === PIN_CA_DO_DAI) guiPin(moi);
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
          <p className="sub">Nhập mã 6 số thầy cô đọc hoặc ghi trên bảng. Mở bằng link thầy cô gửi thì không cần nhập.</p>
          <input
            id="ma-phong"
            className="codein"
            inputMode="numeric"
            maxLength={6}
            value={maPhong}
            autoFocus
            aria-label="Mã phòng"
            onChange={(e) => setMaPhong(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && maPhong.length === 6 && (setLoi(''), setBuoc({ b: 'sbd' }))}
            style={{ marginTop: 14 }}
          />
          {loi && <p className="err">{loi}</p>}
          <button type="button" className="btn p" style={{ width: '100%', marginTop: 14 }} disabled={maPhong.length !== 6} onClick={() => { setLoi(''); setBuoc({ b: 'sbd' }); }}>
            Tiếp tục
          </button>
        </div>
      </KhungVao>
    );

  if (buoc.b === 'sbd')
    return (
      <KhungVao buoc="sbd">
        <div className="card narrow">
          <label className="nhan" htmlFor="sbd">Số báo danh</label>
          <p className="sub">Nhập số báo danh của em (thầy cô đã phát hoặc ghi trên bảng).</p>
          <input
            id="sbd"
            className="codein"
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={30}
            value={sbd}
            autoFocus
            aria-label="Số báo danh"
            onChange={(e) => setSbd(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && sbd && !dangGui && timSbd()}
            style={{ marginTop: 14 }}
          />
          {loi && <p className="err">{loi}</p>}
          <button type="button" className="btn p" style={{ width: '100%', marginTop: 14 }} disabled={!sbd || dangGui} onClick={timSbd}>
            {dangGui ? 'Đang tìm…' : 'Tiếp tục'}
          </button>
          <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => { setLoi(''); setBuoc({ b: 'ma' }); }}>Đổi mã phòng</button>
        </div>
      </KhungVao>
    );

  if (buoc.b === 'xacnhan') {
    const { kq } = buoc;
    // Tên đang thi ở máy khác: chỉ máy đã vào lần trước (nhớ số báo danh) được vào lại; máy khác gọi thầy cô mở khoá.
    const biChan = kq.dangThi && localStorage.getItem('tm-sbd:' + maPhong) !== buoc.sbd;
    return (
      <KhungVao buoc="xacnhan">
        <div className="card narrow" style={{ textAlign: 'center' }}>
          <p className="sub">{kq.tenCa} · {kq.thoiLuongPhut} phút</p>
          <p className="sub" style={{ marginTop: 14 }}>Số báo danh {buoc.sbd} là</p>
          <h1>{kq.hoTen}</h1>
          {biChan && <p className="err">Số báo danh này đang thi ở máy khác. Gọi thầy cô nếu em đổi máy.</p>}
          <button
            type="button"
            className="btn p"
            style={{ width: '100%', marginTop: 14 }}
            disabled={biChan}
            onClick={() => {
              localStorage.setItem('tm-sbd:' + maPhong, buoc.sbd);
              setPin('');
              setLoi('');
              setBuoc({ b: 'pin', sbd: buoc.sbd, kq });
            }}
          >
            Đúng là em
          </button>
          <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => { setLoi(''); setBuoc({ b: 'sbd' }); }}>Không phải em</button>
        </div>
      </KhungVao>
    );
  }

  return (
    <KhungVao buoc="pin">
      <div className="card narrow" style={{ textAlign: 'center' }}>
        <h1>{buoc.kq.hoTen}</h1>
        <p className="sub">Nhập PIN {PIN_CA_DO_DAI} số thầy cô cho cả lớp</p>
        <div className="pins" aria-label={`Đã nhập ${pin.length} số`}>
          {Array.from({ length: PIN_CA_DO_DAI }, (_, i) => <i key={i} className={i < pin.length ? 'f' : ''} />)}
        </div>
        {loi && <p className="err">{loi}</p>}
        <div className="keys">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((k, i) =>
            k ? <button type="button" key={i} onClick={() => bam(k)} disabled={dangGui} aria-label={k === '←' ? 'Xoá' : k}>{k}</button> : <span key={i} />,
          )}
        </div>
        <button type="button" className="btn" style={{ marginTop: 14 }} onClick={() => { setLoi(''); setBuoc({ b: 'sbd' }); }}>Không phải em</button>
      </div>
    </KhungVao>
  );
}

const CAC_BUOC = [
  ['sbd', 'Số báo danh'],
  ['xacnhan', 'Xác nhận tên'],
  ['pin', 'PIN'],
] as const;

/** Tiêu đề trắng trên nền tím (như trang chủ GVĐM) và dải ba bước, bước đang làm sáng lên. */
function KhungVao({ buoc, children }: { buoc: Buoc['b']; children: ReactNode }) {
  const dangO = buoc === 'ma' ? 0 : CAC_BUOC.findIndex(([k]) => k === buoc);
  return (
    <>
      <div className="hero">
        <h1>Vào phòng thi</h1>
        <p>Nhập số báo danh, xác nhận tên rồi nhập PIN của ca thi.</p>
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
