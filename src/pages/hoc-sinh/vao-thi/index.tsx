// Vào phòng: mở link ca thi (mã phòng nằm trong link) → nhập số báo danh → xác nhận đúng họ tên là vào làm bài.
// Vào bằng địa chỉ /hs/ trơn thì có thêm bước nhập mã phòng 6 số. Có mã phòng là hiện ngay lớp, bài thi, giờ bắt đầu ca.
import { useEffect, useState, type ReactNode } from 'react';
import { cauLoi, LoiApp } from '../../../core/utils/loi';
import { layHoTen, layThongTinPhong, vaoPhong, type KetQuaSbd, type KetQuaVao, type ThongTinPhong } from '../../../features/lam-bai';
import { maMay } from '../../../features/bao-mat';
import { TRANG_BAO_MAT } from '../../../core/constants/dieuKhoan';

const LOI_VAO = {
  MAT_MANG: 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
  // Câu chung "Dữ liệu chưa đúng" khó hiểu với học sinh (gặp cả khi máy chủ chưa cập nhật bản mới).
  DU_LIEU_SAI: 'Sai mã phòng thi',
};

type Buoc = { b: 'ma' } | { b: 'sbd' } | { b: 'xacnhan'; sbd: string; kq: KetQuaSbd };

/** Mã phòng trong link ca thi: /hs/#123456 hoặc /hs/?p=123456 (link ngắn /123456 được index.html chuyển về /hs/#123456). */
function maPhongTuLink(): string {
  const m = /^#?\/?(\d{6})$/.exec(location.hash) ?? /[?&]p=(\d{6})(?:&|$)/.exec(location.search);
  return m?.[1] ?? '';
}

export function VaoThi({ onVao, onDaNop }: { onVao(kq: KetQuaVao): void; onDaNop(bienNhan: string): void }) {
  const tuLink = maPhongTuLink();
  const [maPhong, setMaPhong] = useState(tuLink);
  const [phong, setPhong] = useState<ThongTinPhong | null>(null);
  const [buoc, setBuoc] = useState<Buoc>({ b: tuLink ? 'sbd' : 'ma' });
  const [sbd, setSbd] = useState('');
  const [loi, setLoi] = useState('');
  const [dangGui, setDangGui] = useState(false);

  /** Mã phòng → lớp, bài thi; sai mã hoặc ca đã đóng thì ở lại bước nhập mã phòng. */
  const moPhong = async (ma: string) => {
    setDangGui(true);
    setLoi('');
    try {
      setPhong(await layThongTinPhong(ma));
      setBuoc((b) => (b.b === 'ma' ? { b: 'sbd' } : b));
    } catch (e) {
      setPhong(null);
      setLoi(cauLoi(e, LOI_VAO));
      setBuoc({ b: 'ma' });
    }
    setDangGui(false);
  };
  // Mở bằng link: lấy thông tin phòng ngay, học sinh vẫn gõ số báo danh được trong lúc chờ.
  useEffect(() => {
    if (tuLink) void moPhong(tuLink);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi mở trang
  }, []);

  const timSbd = async () => {
    const s = sbd.trim();
    setDangGui(true);
    setLoi('');
    try {
      setBuoc({ b: 'xacnhan', sbd: s, kq: await layHoTen(maPhong, s) });
    } catch (e) {
      setLoi(cauLoi(e, LOI_VAO));
      // Mã phòng sai/đã đóng: quay về bước nhập mã phòng thay vì kẹt ở ô số báo danh.
      if (e instanceof LoiApp && (e.ma === 'PHONG_KHONG_CO' || e.ma === 'HET_GIO')) {
        setPhong(null);
        setBuoc({ b: 'ma' });
      }
    }
    setDangGui(false);
  };

  const vaoThi = async (soBd: string) => {
    if (dangGui) return;
    setDangGui(true);
    setLoi('');
    try {
      onVao(await vaoPhong(maPhong, soBd, maMay()));
    } catch (e) {
      if (e instanceof LoiApp && e.ma === 'DA_NOP' && typeof e.them.bienNhan === 'string') return onDaNop(e.them.bienNhan);
      setLoi(cauLoi(e, LOI_VAO));
    }
    setDangGui(false);
  };

  if (buoc.b === 'ma')
    return (
      <KhungVao buoc="ma" phong={null} maPhong="">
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
            onKeyDown={(e) => e.key === 'Enter' && maPhong.length === 6 && !dangGui && moPhong(maPhong)}
            style={{ marginTop: 14 }}
          />
          {loi && <p className="err">{loi}</p>}
          <button type="button" className="btn p" style={{ width: '100%', marginTop: 14 }} disabled={maPhong.length !== 6 || dangGui} onClick={() => moPhong(maPhong)}>
            {dangGui ? 'Đang mở phòng…' : 'Tiếp tục'}
          </button>
        </div>
      </KhungVao>
    );

  if (buoc.b === 'sbd')
    return (
      <KhungVao buoc="sbd" phong={phong} maPhong={maPhong}>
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
          <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => { setLoi(''); setPhong(null); setBuoc({ b: 'ma' }); }}>Đổi mã phòng</button>
        </div>
      </KhungVao>
    );

  const { kq } = buoc;
  // Tên đang thi ở máy khác: chỉ máy đã vào lần trước (nhớ số báo danh) được vào lại; máy khác gọi thầy cô mở khoá.
  const biChan = kq.dangThi && localStorage.getItem('tm-sbd:' + maPhong) !== buoc.sbd;
  return (
    <KhungVao buoc="xacnhan" phong={phong} maPhong={maPhong}>
      <div className="card narrow" style={{ textAlign: 'center' }}>
        {!phong && <p className="sub">{kq.tenCa} · {kq.thoiLuongPhut} phút</p>}
        <p className="sub" style={{ marginTop: 14 }}>Số báo danh {buoc.sbd} là</p>
        <h1>{kq.hoTen}</h1>
        {biChan && <p className="err">Số báo danh này đang thi ở máy khác. Gọi thầy cô nếu em đổi máy.</p>}
        {loi && <p className="err">{loi}</p>}
        <button
          type="button"
          className="btn p"
          style={{ width: '100%', marginTop: 14 }}
          disabled={biChan || dangGui}
          onClick={() => {
            localStorage.setItem('tm-sbd:' + maPhong, buoc.sbd);
            void vaoThi(buoc.sbd);
          }}
        >
          {dangGui ? 'Đang vào…' : 'Đúng là em, vào thi'}
        </button>
        <button type="button" className="btn" style={{ width: '100%', marginTop: 8 }} disabled={dangGui} onClick={() => { setLoi(''); setBuoc({ b: 'sbd' }); }}>Không phải em</button>
      </div>
    </KhungVao>
  );
}

const CAC_BUOC = [
  ['sbd', 'Số báo danh'],
  ['xacnhan', 'Xác nhận tên'],
] as const;

/** "6A" → "Lớp 6A"; giáo viên đã đặt tên "Lớp 6A" thì giữ nguyên. */
const tenLopDayDu = (ten: string) => (/^lớp\s/i.test(ten) ? ten : `Lớp ${ten}`);
const gio = (ms: number) => new Date(ms).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

/** Tiêu đề trắng trên nền tím (như trang chủ GVĐM): lớp, bài thi, ca; dưới là dải hai bước, bước đang làm sáng lên. */
function KhungVao({ buoc, phong, maPhong, children }: { buoc: Buoc['b']; phong: ThongTinPhong | null; maPhong: string; children: ReactNode }) {
  const dangO = buoc === 'ma' ? 0 : CAC_BUOC.findIndex(([k]) => k === buoc);
  return (
    <>
      <div className="hero">
        <h1>Vào phòng thi</h1>
        {phong ? (
          <div className="phong-tin">
            {phong.tenLop && <h2>{tenLopDayDu(phong.tenLop)}</h2>}
            <p className="de">{phong.tenDe}</p>
            <p>Phòng {maPhong} · Ca bắt đầu {gio(phong.batDau)} · {phong.thoiLuongPhut} phút</p>
          </div>
        ) : (
          <p>Nhập số báo danh rồi xác nhận đúng tên em.</p>
        )}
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
      <p className="chinh-sach">
        Bài làm của em được lưu để thầy cô chấm điểm. <a href={TRANG_BAO_MAT} target="_blank" rel="noopener noreferrer">Chính sách bảo mật</a>
      </p>
    </>
  );
}
