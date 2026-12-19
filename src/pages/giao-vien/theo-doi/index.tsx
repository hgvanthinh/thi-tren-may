// Trang Theo dõi phòng thi: nghe ca và bài làm bằng onSnapshot (Firestore đẩy về khi có đổi), sơ đồ ghế, mở khoá, kết thúc ca.
// "Mất kết nối" tính theo giờ máy giáo viên so với lần lưu cuối (giờ máy chủ): máy giáo viên lệch giờ nhiều thì hiện sai.
import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { cauLoi } from '../../../core/utils/loi';
import { dsHocSinh, type HocSinh } from '../../../features/lop-hoc';
import { ketThucCa, moKhoa, ngheBaiLam, ngheCa, type BaiLam, type CaThi } from '../../../features/ca-thi';
import { tomTat, trangThaiGhe, demTheoLop, roiNhieu, type DongTomTat, type HienThiGhe } from '../../../features/theo-doi';
import { AN_HAN_NOP_PHUT } from '../../../core/constants/hangSo';
import { HopXacNhan, Khoi, LOI_GV, baoNhanh } from '../chung';
import { NEN_DAU } from '../chuDe';

/** Link ca thi: mở là vào thẳng bước nhập số báo danh (mã phòng nằm trong link). */
const linkCa = (maPhong: string) => `${location.origin}/hs/#${maPhong}`;

type Viec = { loai: 'mo'; dong: DongTomTat; doiMay: boolean } | { loai: 'ket_thuc' };

const MAU_GHE: Record<HienThiGhe['lop'], { nen: string; vien: string }> = {
  wait: { nen: '#f8fafc', vien: '#cbd5e1' },
  doing: { nen: '#eef2ff', vien: '#667eea' },
  done: { nen: '#ecfdf5', vien: '#10b981' },
  off: { nen: '#fff7ed', vien: '#f97316' },
  sync: { nen: '#fefce8', vien: '#eab308' },
  pend: { nen: '#fef2f2', vien: '#ef4444' },
};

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
  const lam = async () => {
    if (!viec) return;
    setDangLam(true);
    try {
      if (viec.loai === 'mo') {
        if (viec.dong.baiId) await moKhoa(viec.dong.baiId, viec.doiMay);
        baoNhanh(viec.doiMay ? 'Đã cho đổi máy' : 'Đã mở khoá');
      } else baoNhanh(`Đã kết thúc ca, chốt ${(await ketThucCa(caId)).soBai} bài đang làm`);
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangLam(false);
    setViec(undefined);
  };

  const the = [
    [dem.doing, 'Đang làm', MAU_GHE.doing.vien],
    [dem.done, 'Đã nộp', MAU_GHE.done.vien],
    [dem.pend + dem.wait, 'Bị khoá / chưa vào', MAU_GHE.pend.vien],
    [dem.off + dem.sync, 'Mất kết nối, bài vẫn lưu', MAU_GHE.off.vien],
    [dem.roi, 'Có rời màn hình', '#764ba2'],
  ] as const;

  return (
    <>
      <Khoi
        to
        tieuDe={`Phòng ${ca.maPhong}`}
        phu={
          <>
            {ca.ten} · {ca.trangThai === 'mo' ? `còn khoảng ${conPhut} phút` : 'đã kết thúc'} · tự cập nhật khi có thay đổi
            {loi && <Typography component="span" color="error"> · {loi}</Typography>}
          </>
        }
        nut={
          <>
            <Button variant="outlined" href="#ket-qua">← Các ca thi</Button>
            <Button variant="outlined" href={'#ket-qua/' + caId}>Xem điểm</Button>
            {ca.trangThai === 'mo' && <Button variant="contained" color="error" onClick={() => setViec({ loai: 'ket_thuc' })}>Kết thúc ca</Button>}
          </>
        }
      >
        {/* Link và mã phòng to để chiếu lên màn hình lớp: bấm "Bắt đầu" là vào thẳng đây. */}
        {ca.trangThai === 'mo' && (
          <Box sx={{ mb: 3, p: { xs: 2, md: 3 }, textAlign: 'center', borderRadius: 3, color: '#fff', background: NEN_DAU }}>
            <Typography sx={{ opacity: 0.9 }}>Học sinh mở link <b>{linkCa(ca.maPhong)}</b></Typography>
            <Typography sx={{ opacity: 0.9 }}>(hoặc mở {location.host}/hs rồi nhập mã phòng), nhập số báo danh rồi xác nhận tên</Typography>
            <Typography sx={{ opacity: 0.9, mt: 1 }}>Mã phòng</Typography>
            <Typography sx={{ fontSize: { xs: 44, md: 64 }, fontWeight: 800, letterSpacing: 8, fontFamily: 'monospace', lineHeight: 1.2 }}>{ca.maPhong}</Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={() => navigator.clipboard.writeText(linkCa(ca.maPhong)).then(() => baoNhanh('Đã chép link ca thi'), () => baoNhanh('Không chép được, hãy chép tay'))}
              sx={{ mt: 1, color: '#fff', borderColor: 'rgba(255,255,255,.6)' }}
            >
              Chép link
            </Button>
          </Box>
        )}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 1.5, mb: 3 }}>
          {the.map(([so, nhan, mau]) => (
            <Paper key={nhan} variant="outlined" sx={{ p: 1.5, borderLeft: 4, borderLeftColor: mau }}>
              <Typography sx={{ fontSize: 28, fontWeight: 800, lineHeight: 1.1 }}>{so}</Typography>
              <Typography variant="body2" color="text.secondary">{nhan}</Typography>
            </Paper>
          ))}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 1.5 }}>
          {ds.map((d, i) => {
            const g = trangThaiGhe(d, ca.soCau);
            // Rời màn hình đủ nhiều thì cả ô đỏ (như bị khoá), dòng trạng thái giữ nguyên chữ.
            const baoDo = roiNhieu(d.roiManHinh, ca.caiDat.khoaSau);
            const mau = baoDo ? MAU_GHE.pend : MAU_GHE[g.lop];
            const coBai = !!d.baiId && d.trangThai !== 'da_nop' && ca.trangThai === 'mo';
            return (
              <Paper key={d.hocSinhId} variant="outlined" sx={{ p: 1.25, bgcolor: mau.nen, borderColor: mau.vien, borderWidth: 2 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">{String(i + 1).padStart(2, '0')}</Typography>
                  {d.roiManHinh > 0 && (
                    <Typography variant="caption" sx={baoDo ? { color: MAU_GHE.pend.vien, fontWeight: 800, fontSize: 14 } : { color: '#764ba2', fontWeight: 700 }}>
                      rời {d.roiManHinh}
                    </Typography>
                  )}
                </Stack>
                {/* Đủ họ tên (không rút gọn) để không nhầm hai em trùng tên. */}
                <Typography sx={{ fontWeight: 700, lineHeight: 1.25, my: 0.5 }}>{d.hoTen}</Typography>
                <Typography variant="body2" sx={{ color: mau.vien, fontWeight: 600 }}>{g.nhan}</Typography>
                <LinearProgress variant="determinate" value={ca.soCau ? (d.soCau / ca.soCau) * 100 : 0} sx={{ mt: 1, height: 6, borderRadius: 3 }} />
                {coBai && (
                  <Stack direction="row" spacing={0.5} sx={{ mt: 1 }}>
                    {g.coTheMoKhoa && (
                      <Button size="small" variant="contained" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: false })}>Mở khoá</Button>
                    )}
                    <Button size="small" variant="outlined" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: true })}>Cho đổi máy</Button>
                  </Stack>
                )}
              </Paper>
            );
          })}
        </Box>
      </Khoi>
      {viec && (
        <HopXacNhan
          tieuDe={viec.loai === 'ket_thuc' ? 'Kết thúc ca thi?' : viec.doiMay ? `Cho ${viec.dong.hoTen} đổi máy?` : `Mở khoá cho ${viec.dong.hoTen}?`}
          nutDongY={viec.loai === 'ket_thuc' ? 'Kết thúc ca' : viec.doiMay ? 'Cho đổi máy' : 'Mở khoá'}
          nguyHiem={viec.loai === 'ket_thuc'}
          dangLam={dangLam}
          onHuy={() => setViec(undefined)}
          onDongY={lam}
        >
          <Typography>
            {viec.loai === 'ket_thuc'
              ? `Bài đang làm được chốt bằng lần lưu gần nhất. Máy chưa gửi được sẽ hiện "Chờ máy gửi bài" và còn ${AN_HAN_NOP_PHUT} phút để gửi.`
              : viec.doiMay
                ? 'Em vào lại trên máy mới bằng mã cá nhân; bài đã gửi lên máy chủ được giữ. Máy cũ không gửi bài được nữa.'
                : 'Em làm tiếp trên máy đang dùng, bài giữ nguyên. Việc mở khoá được ghi nhật ký.'}
          </Typography>
        </HopXacNhan>
      )}
    </>
  );
}
