// Trang Theo dõi phòng thi: nghe ca và bài làm bằng onSnapshot (Firestore đẩy về khi có đổi), sơ đồ ghế, mở khoá, kết thúc ca.
// "Mất kết nối" tính theo giờ máy giáo viên so với lần lưu cuối (giờ máy chủ): máy giáo viên lệch giờ nhiều thì hiện sai.
import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import { cauLoi } from '../../../core/utils/loi';
import { dsHocSinh, type HocSinh } from '../../../features/lop-hoc';
import { giaiDoanCa, ketThucCa, moKhoa, ngheBaiLam, ngheCa, type BaiLam, type CaThi } from '../../../features/ca-thi';
import { baiConDo, tomTat, trangThaiGhe, demTheoLop, roiNhieu, type DongTomTat, type HienThiGhe } from '../../../features/theo-doi';
import { AN_HAN_NOP_PHUT } from '../../../core/constants/hangSo';
import { HopXacNhan, Khoi, LOI_GV, baoNhanh } from '../chung';
import { duongQr } from './maQr';
import './theo-doi.css';

/** Link ca thi dạng ngắn /123456 (index.html chuyển sang /hs/#123456): mở là vào thẳng bước nhập số báo danh. */
const linkCa = (maPhong: string) => `${location.origin}/${maPhong}`;

/** Mã QR của link ca: học sinh dùng máy tính bảng/điện thoại quét là vào thẳng bước nhập số báo danh. */
function MaQr({ chu }: { chu: string }) {
  const { co, d } = useMemo(() => duongQr(chu), [chu]);
  return (
    <svg className="tdg-qr" viewBox={`-2 -2 ${co + 4} ${co + 4}`} role="img" aria-label="Mã QR vào phòng thi">
      <rect x="-2" y="-2" width={co + 4} height={co + 4} fill="#fff" />
      <path d={d} fill="#0f172a" shapeRendering="crispEdges" />
    </svg>
  );
}

type Viec = { loai: 'mo'; dong: DongTomTat; doiMay: boolean } | { loai: 'ket_thuc' };

// Hình vẽ phòng máy (viewBox 0 0 120 104): vẽ một lần trong <defs>, mỗi ô dùng lại bằng <use>.
const DA = '#e8b48f';
const HINH = (
  <svg className="tdg-an" aria-hidden="true">
    <defs>
      <g id="tdg-may">
        <rect y="58" width="120" height="9" fill="#c8a27a" />
        <rect y="66" width="120" height="3" fill="#a47c55" />
        <rect x="53" y="48" width="14" height="8" fill="#64748b" />
        <rect x="44" y="55" width="32" height="4" rx="2" fill="#475569" />
        <rect x="22" y="4" width="76" height="46" rx="4" fill="#1e293b" />
      </g>
      <g id="tdg-lung">
        <path d="M30 104C30 86 42 80 60 80s30 6 30 24Z" fill="#fff" stroke="#cbd5e1" />
        <path d="M48 82 60 97 72 82Z" fill="var(--khan)" />
        <rect x="55" y="73" width="10" height="9" fill={DA} />
        <circle cx="47" cy="67" r="3" fill={DA} />
        <circle cx="73" cy="67" r="3" fill={DA} />
      </g>
      <g id="tdg-hs-0">
        <use href="#tdg-lung" />
        <circle cx="60" cy="65" r="13" fill="var(--toc)" />
      </g>
      <g id="tdg-hs-1">
        <use href="#tdg-lung" />
        <path d="M47 64C46 78 47 86 50 89h20c3-3 4-11 3-25Z" fill="var(--toc)" />
        <circle cx="60" cy="64" r="13.5" fill="var(--toc)" />
      </g>
      <g id="tdg-hs-2">
        <use href="#tdg-lung" />
        <circle cx="60" cy="65" r="13" fill="var(--toc)" />
        <rect x="57" y="71" width="6" height="17" rx="3" fill="var(--toc)" />
        <rect x="56" y="73" width="8" height="3" rx="1.5" fill="#ec4899" />
      </g>
      <g id="tdg-tua">
        <rect x="42" y="92" width="36" height="12" rx="4" fill="#64748b" />
      </g>
    </defs>
  </svg>
);

/** Nội dung trên màn hình máy theo trạng thái (vùng màn hình: x 26–94, y 8–46). */
function ManHinh({ lop, tiLe }: { lop: HienThiGhe['lop']; tiLe: number }) {
  if (lop === 'doing')
    return (
      <g fill="#a5b4fc">
        <rect x="32" y="13" width="40" height="3" />
        <rect x="32" y="19" width="54" height="3" />
        <rect x="32" y="25" width="30" height="3" />
        <rect x="32" y="36" width="56" height="5" rx="2.5" fill="#c7d2fe" />
        <rect x="32" y="36" width={Math.max(5, 56 * tiLe)} height="5" rx="2.5" fill="#667eea" />
      </g>
    );
  if (lop === 'done')
    return (
      <>
        <circle cx="60" cy="27" r="11" fill="#10b981" />
        <path d="m54 27 4 4 8-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  if (lop === 'pend')
    return (
      <>
        <path d="M55 26v-4a5 5 0 0 1 10 0v4" stroke="#dc2626" strokeWidth="3" fill="none" />
        <rect x="51" y="25" width="18" height="14" rx="2" fill="#dc2626" />
      </>
    );
  if (lop === 'off')
    return (
      <>
        <path d="M60 14 73 38H47Z" fill="#f97316" strokeLinejoin="round" />
        <rect x="58.5" y="22" width="3" height="9" rx="1.5" fill="#fff" />
        <circle cx="60" cy="34" r="1.7" fill="#fff" />
      </>
    );
  if (lop === 'sync') return <path d="M52 15h16l-8 12 8 12H52l8-12Z" fill="#eab308" />;
  return null;
}

export function TrangTheoDoi({ gvId, caId }: { gvId: string; caId: string }) {
  const [ca, setCa] = useState<CaThi | null>();
  const [bai, setBai] = useState<BaiLam[]>([]);
  const [hs, setHs] = useState<HocSinh[]>();
  const [loi, setLoi] = useState('');
  const [viec, setViec] = useState<Viec>();
  const [dangLam, setDangLam] = useState(false);
  const [bayGio, setBayGio] = useState(() => Date.now());

  useEffect(() => {
    const bao = (e: unknown) => setLoi(cauLoi(e, LOI_GV));
    const huyCa = ngheCa(caId, setCa, bao);
    const huyBai = ngheBaiLam(gvId, caId, setBai, bao);
    return () => {
      huyCa();
      huyBai();
    };
  }, [gvId, caId]);

  const lopId = ca?.lopId;
  useEffect(() => {
    if (!lopId) return;
    dsHocSinh(gvId, lopId).then(setHs, (e) => setLoi(cauLoi(e, LOI_GV)));
  }, [gvId, lopId]);

  useEffect(() => {
    const t = setInterval(() => setBayGio(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);

  const ds = useMemo(() => (hs ? tomTat(hs, bai, bayGio) : []), [hs, bai, bayGio]);

  if (ca === null) return <Alert severity="warning">Không tìm thấy ca này.</Alert>;
  if (!ca || !hs) return loi ? <Alert severity="error">{loi}</Alert> : <LinearProgress />;

  const dem = demTheoLop(ds, ca.soCau);
  const conPhut = Math.max(0, Math.ceil((ca.hanNop - bayGio) / 60000));
  const giaiDoan = giaiDoanCa(ca, bayGio);
  const conDo = baiConDo(ca, bai);
  const moTaGio = {
    // Giờ tính riêng từng em: hạn của ca là hạn của em vào muộn nhất.
    dang_thi: ca.vaoMuonPhut ? `giờ tính riêng từng em, ca đóng sau khoảng ${conPhut} phút` : `còn khoảng ${conPhut} phút`,
    an_han: 'đã hết giờ, đang nhận bài nộp cuối từ các máy',
    cho_ket_thuc: 'đã hết giờ, máy chủ sẽ tự kết thúc ca và chốt bài còn dở trong ít phút',
    ket_thuc: 'đã kết thúc',
  }[giaiDoan];
  const lam = async () => {
    if (!viec) return;
    setDangLam(true);
    try {
      if (viec.loai === 'mo') {
        if (viec.dong.baiId) await moKhoa(viec.dong.baiId, viec.doiMay);
        baoNhanh(viec.doiMay ? 'Đã cho đổi máy' : 'Đã mở khoá');
      } else baoNhanh(`${ca.trangThai === 'mo' ? 'Đã kết thúc ca, chốt' : 'Đã chốt'} ${(await ketThucCa(caId)).soBai} bài đang làm`);
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangLam(false);
    setViec(undefined);
  };

  const the = [
    [dem.doing, 'Đang làm', 'doing'],
    [dem.done, 'Đã nộp', 'done'],
    [dem.pend + dem.wait, 'Bị khoá / chưa vào', 'pend'],
    [dem.off + dem.sync, 'Mất kết nối, bài vẫn lưu', 'off'],
    [dem.roi, 'Có rời màn hình', 'roi'],
  ] as const;

  return (
    <>
      <Khoi
        to
        tieuDe={`Phòng ${ca.maPhong}`}
        phu={
          <>
            {ca.ten} · {moTaGio} · tự cập nhật khi có thay đổi
            {loi && <Typography component="span" color="error"> · {loi}</Typography>}
          </>
        }
        nut={
          <>
            <Button variant="outlined" href="#ket-qua">← Các ca thi</Button>
            <Button variant="outlined" href={'#ket-qua/' + caId}>Xem điểm</Button>
            {ca.trangThai === 'mo' && <Button variant="contained" color="error" onClick={() => setViec({ loai: 'ket_thuc' })}>Kết thúc ca</Button>}
            {conDo > 0 && <Button variant="contained" color="error" onClick={() => setViec({ loai: 'ket_thuc' })}>Chốt lại {conDo} bài còn dở</Button>}
          </>
        }
      >
        {conDo > 0 && (
          <Alert severity="warning" sx={{ mb: 1 }}>
            Ca đã kết thúc nhưng còn <b>{conDo} bài</b> chưa được chốt, chưa có điểm. Bấm "Chốt lại" để làm nốt.
          </Alert>
        )}
        {HINH}
        {/* Mã phòng (chiếu lên màn hình lớp; bấm "Bắt đầu" là vào thẳng đây) + bộ đếm chung một dải, màn hẹp tự xuống hàng. */}
        <div className="tdg-tren">
          {giaiDoan === 'dang_thi' && (
            <div className="tdg-loa">
              <MaQr chu={linkCa(ca.maPhong)} />
              <div className="tdg-ma-khoi">
                <span>Mã phòng</span>
                <b className="tdg-ma">{ca.maPhong}</b>
              </div>
              <div className="tdg-loa-chu">
                <p>Học sinh quét mã QR, hoặc mở</p>
                <p className="tdg-link">{location.host}/{ca.maPhong}</p>
                <p>rồi nhập số báo danh, xác nhận tên</p>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => navigator.clipboard.writeText(linkCa(ca.maPhong)).then(() => baoNhanh('Đã chép link ca thi'), () => baoNhanh('Không chép được, hãy chép tay'))}
                  sx={{ mt: 0.5, color: '#fff', borderColor: 'rgba(255,255,255,.6)' }}
                >
                  Chép link
                </Button>
              </div>
            </div>
          )}
          <div className="tdg-dems">
            {the.map(([so, nhan, tt]) => (
              <div key={nhan} className="tdg-dem" data-tt={tt}>
                <b>{so}</b>
                <span>{nhan}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="tdg-phong">
          <div className="tdg-bang">BẢNG · Phòng {ca.maPhong} · {ds.length} học sinh</div>
          <div className="tdg-day">
            {ds.map((d, i) => {
              const g = trangThaiGhe(d, ca.soCau);
              // Rời màn hình đủ nhiều thì ô báo đỏ (như bị khoá), dòng trạng thái giữ nguyên chữ.
              const baoDo = roiNhieu(d.roiManHinh, ca.caiDat.khoaSau);
              const coBai = !!d.baiId && d.trangThai !== 'da_nop' && giaiDoan === 'dang_thi';
              return (
                <div key={d.hocSinhId} className="tdg-ghe" data-tt={g.lop} data-do={baoDo || undefined}>
                  {/* Số báo danh để dò với danh sách lớp; em đã bị xoá khỏi lớp thì không có. */}
                  {d.maHs && <span className="tdg-so">{d.maHs}</span>}
                  {d.roiManHinh > 0 && <span className="tdg-roi">rời {d.roiManHinh}</span>}
                  <svg viewBox="0 0 120 104" aria-hidden="true">
                    <use href="#tdg-may" />
                    <rect className="tdg-man" x="26" y="8" width="68" height="38" rx="2" />
                    <ManHinh lop={g.lop} tiLe={ca.soCau ? d.soCau / ca.soCau : 0} />
                    {/* Chưa vào: chỉ máy tắt; đã vào: em ngồi trước máy (nhìn từ sau lưng), kiểu tóc đổi theo thứ tự cho đỡ giống nhau. */}
                    {g.lop !== 'wait' && (
                      <>
                        <use href={`#tdg-hs-${i % 3}`} />
                        <use href="#tdg-tua" />
                      </>
                    )}
                  </svg>
                  {/* Đủ họ tên (không rút gọn) để không nhầm hai em trùng tên. */}
                  <div className="tdg-ten">{d.hoTen}</div>
                  <div className="tdg-tt">{g.nhan}</div>
                  {coBai && (
                    <div className="tdg-nuts">
                      {g.coTheMoKhoa && (
                        <button type="button" className="tdg-nut chinh" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: false })}>Mở khoá</button>
                      )}
                      <button type="button" className="tdg-nut" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: true })}>Đổi máy</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Khoi>
      {viec && (
        <HopXacNhan
          tieuDe={viec.loai === 'ket_thuc' ? (ca.trangThai === 'mo' ? 'Kết thúc ca thi?' : 'Chốt lại bài còn dở?') : viec.doiMay ? `Cho ${viec.dong.hoTen} đổi máy?` : `Mở khoá cho ${viec.dong.hoTen}?`}
          nutDongY={viec.loai === 'ket_thuc' ? (ca.trangThai === 'mo' ? 'Kết thúc ca' : 'Chốt bài') : viec.doiMay ? 'Cho đổi máy' : 'Mở khoá'}
          nguyHiem={viec.loai === 'ket_thuc'}
          dangLam={dangLam}
          onHuy={() => setViec(undefined)}
          onDongY={lam}
        >
          <Typography>
            {viec.loai === 'ket_thuc'
              ? `Bài đang làm được chốt bằng lần lưu gần nhất. Máy chưa gửi được sẽ hiện "Chờ máy gửi bài" và còn ${AN_HAN_NOP_PHUT} phút để gửi.`
              : viec.doiMay
                ? 'Em vào lại trên máy mới bằng mã phòng và số báo danh; bài đã gửi lên máy chủ được giữ. Máy cũ không gửi bài được nữa.'
                : 'Em làm tiếp trên máy đang dùng, bài giữ nguyên. Việc mở khoá được ghi nhật ký.'}
          </Typography>
        </HopXacNhan>
      )}
    </>
  );
}
