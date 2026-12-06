// Trang Lớp học, theo trang Lớp học của Chấm bài trên giấy (GVĐM): mỗi lớp một thẻ, nút chính "Bắt đầu" mở ca thi cho lớp đó.
// Tạo lớp bằng cách dán danh sách (Mã HS ⇥ Họ tên), app sinh mã cá nhân 4 số.
import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Badge from '@mui/icons-material/BadgeOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { dsCaCuaLop } from '../../../features/ca-thi';
import { taiBangDiemLop } from '../../../features/xuat-excel';
import { docDanhSach, dsHocSinh, dsLop, taoLop, xoaLop, LOP_TOI_DA, type HocSinh, type KetQuaDoc, type Lop } from '../../../features/lop-hoc';
import { DauTrang, HopXacNhan, LOI_GV, LUOI_THE, The, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU, NEN_NUT_XANH } from '../chuDe';
import { HopBatDau } from '../ca-thi';

const LOP_GIA = ['STT\tMã HS\tHọ và tên', '1\tHSGIA001\tNguyễn Văn An', '2\tHSGIA002\tTrần Thị Bình', '3\tHSGIA003\tLò Văn Chung', '4\tHSGIA004\tGiàng Thị Dung', '5\tHSGIA005\tMa Văn Em'].join('\n');

export function TrangLop({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<Lop[]>();
  const [loi, setLoi] = useState('');
  const [taoMoi, setTaoMoi] = useState(false);
  const [xemMa, setXemMa] = useState<Lop>();
  const [batDau, setBatDau] = useState<Lop>();
  const [xoa, setXoa] = useState<Lop>();

  const tai = useCallback(() => dsLop(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  const nutTao = (chu: string) => (
    <Button variant="contained" onClick={() => setTaoMoi(true)} sx={{ background: NEN_DAU }}>{chu}</Button>
  );

  return (
    <>
      <DauTrang
        tieuDe="Lớp học"
        phu={<>Bấm <b>Bắt đầu</b> trên thẻ lớp để mở ca thi. Chỉ lưu Mã HS, Họ tên và mã cá nhân 4 số; dùng tên giả khi thử.</>}
        nut={nutTao('Tạo lớp mới')}
      />
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        {ds?.length === 0 ? (
          <TrongRong bieuTuong="🏫" tieuDe="Chưa có lớp nào" moTa="Tạo lớp bằng cách dán danh sách từ Excel (Mã HS, Họ tên)." nut={nutTao('Tạo lớp đầu tiên')} />
        ) : (
          <Box sx={LUOI_THE}>
            {ds?.map((l) => (
              <The
                key={l.id}
                ten={l.ten}
                bieuTuong="🏫"
                nhan={`${l.soHs} học sinh`}
                nenAnh="linear-gradient(135deg, #bbdefb 0%, #90caf9 100%)"
                moTa={`Năm học ${l.namHoc}`}
                nutChinh={{ chu: 'Bắt đầu', icon: <PlayArrow />, mau: NEN_NUT_XANH, onClick: () => setBatDau(l) }}
                nutPhu={
                  <>
                    <Button size="small" startIcon={<Badge />} onClick={() => setXemMa(l)} sx={{ color: '#2e7d32', fontSize: '0.8rem' }}>
                      Mã cá nhân
                    </Button>
                    <Button size="small" color="error" startIcon={<DeleteOutline />} onClick={() => setXoa(l)} sx={{ fontSize: '0.8rem', ml: 'auto' }}>
                      Xoá
                    </Button>
                  </>
                }
              />
            ))}
          </Box>
        )}
      </TrangThaiTai>
      {taoMoi && <HopTaoLop gvId={gvId} onDong={() => setTaoMoi(false)} onXong={tai} />}
      {xemMa && <HopMaCaNhan gvId={gvId} lop={xemMa} onDong={() => setXemMa(undefined)} />}
      {batDau && <HopBatDau gvId={gvId} lop={batDau} onDong={() => setBatDau(undefined)} />}
      {xoa && <HopXoaLop gvId={gvId} lop={xoa} onDong={() => setXoa(undefined)} onXong={tai} />}
    </>
  );
}

/** Xác nhận xoá lớp; lớp đã có ca thi thì mời tải bảng điểm (.zip, mỗi ca một tệp Excel) trước khi xoá. */
function HopXoaLop({ gvId, lop, onDong, onXong }: { gvId: string; lop: Lop; onDong(): void; onXong(): void }) {
  const [soCa, setSoCa] = useState<number>();
  const [dangTai, setDangTai] = useState(false);
  const [dangXoa, setDangXoa] = useState(false);

  useEffect(() => {
    dsCaCuaLop(gvId, lop.id).then((ds) => setSoCa(ds.length), (e) => baoNhanh(cauLoi(e, LOI_GV)));
  }, [gvId, lop.id]);

  const taiZip = async () => {
    setDangTai(true);
    try {
      await taiBangDiemLop(gvId, lop);
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangTai(false);
  };

  return (
    <HopXacNhan
      tieuDe={`Xoá lớp ${lop.ten}?`}
      nutDongY="Xoá lớp"
      nguyHiem
      dangLam={dangXoa || dangTai}
      onHuy={onDong}
      onDongY={async () => {
        setDangXoa(true);
        try {
          const kq = await xoaLop(lop.id);
          baoNhanh(kq.soCa ? `Đã xoá lớp ${lop.ten} cùng ${kq.soCa} ca thi, ${kq.soBai} bài làm` : `Đã xoá lớp ${lop.ten}`);
          onXong();
        } catch (e) {
          baoNhanh(cauLoi(e, LOI_GV));
        }
        setDangXoa(false);
        onDong();
      }}
    >
      <Typography>
        Xoá hẳn lớp cùng {lop.soHs} học sinh, mã cá nhân, và mọi ca thi, bài làm, bảng điểm của lớp. Không lấy lại được. Lớp còn ca đang mở thì phải kết thúc ca trước.
      </Typography>
      {soCa !== undefined && soCa > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Lớp có <b>{soCa} ca thi</b>. Tải bảng điểm về máy trước khi xoá.
          <Button size="small" variant="outlined" startIcon={<FileDownloadOutlined />} onClick={taiZip} disabled={dangTai || dangXoa} sx={{ mt: 1, display: 'flex' }}>
            {dangTai ? 'Đang tạo tệp…' : 'Tải bảng điểm (.zip)'}
          </Button>
        </Alert>
      )}
    </HopXacNhan>
  );
}

function HopTaoLop({ gvId, onDong, onXong }: { gvId: string; onDong(): void; onXong(): void }) {
  const [ten, setTen] = useState('8A');
  const [namHoc, setNamHoc] = useState('2026-2027');
  const [chu, setChu] = useState('');
  const [xacNhan, setXacNhan] = useState<KetQuaDoc>();
  const [dangLuu, setDangLuu] = useState(false);

  const doc = docDanhSach(chu);
  const quaNhieu = doc.hocSinh.length > LOP_TOI_DA;
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);

  return (
    <Dialog open onClose={onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Tạo lớp mới</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField label="Tên lớp" value={ten} autoFocus onChange={(e) => setTen(e.target.value)} slotProps={{ htmlInput: { maxLength: 50 } }} />
            <TextField label="Năm học" value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" error={!namHocDung} />
          </Stack>
          <TextField
            label="Danh sách (dán từ Excel: Mã HS, Họ tên)"
            value={chu}
            onChange={(e) => setChu(e.target.value)}
            placeholder={'HS001\tNguyễn Văn An'}
            multiline
            minRows={6}
            maxRows={14}
            helperText={`${doc.hocSinh.length} học sinh · tối đa ${LOP_TOI_DA}`}
          />
          {quaNhieu && <Alert severity="warning">Một lớp tối đa {LOP_TOI_DA} học sinh.</Alert>}
          {doc.loi.map((l) => (
            <Alert key={l.dong} severity="error">Dòng {l.dong}: {l.lyDo}</Alert>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setChu(LOP_GIA)} sx={{ mr: 'auto' }}>Điền lớp giả 5 em</Button>
        <Button onClick={onDong}>Huỷ</Button>
        <Button
          variant="contained"
          disabled={!doc.hocSinh.length || doc.loi.length > 0 || quaNhieu || !namHocDung || !ten.trim()}
          onClick={() => setXacNhan(doc)}
          sx={{ background: NEN_DAU }}
        >
          Lưu lớp ({doc.hocSinh.length} em)
        </Button>
      </DialogActions>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu lớp ${ten.trim()} với ${xacNhan.hocSinh.length} học sinh?`}
          nutDongY="Lưu lớp"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(undefined)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoLop(gvId, ten.trim(), namHoc, xacNhan);
              baoNhanh('Đã lưu lớp');
              onXong();
              onDong();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(undefined);
            }
          }}
        >
          <Typography>App sẽ sinh mã cá nhân 4 số cho từng em. Xem và in mã ở nút "Mã cá nhân" trên thẻ lớp.</Typography>
        </HopXacNhan>
      )}
    </Dialog>
  );
}

/** Bảng mã cá nhân để phát cho học sinh; nút In chỉ in hộp này (xem IN_HOP_THOAI ở khung trang). */
function HopMaCaNhan({ gvId, lop, onDong }: { gvId: string; lop: Lop; onDong(): void }) {
  const [hs, setHs] = useState<HocSinh[]>();
  const [loi, setLoi] = useState('');
  useEffect(() => {
    dsHocSinh(gvId, lop.id).then(setHs, (e) => setLoi(cauLoi(e, LOI_GV)));
  }, [gvId, lop.id]);

  return (
    <Dialog open onClose={onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Lớp {lop.ten}: mã cá nhân để phát cho học sinh</DialogTitle>
      <DialogContent dividers>
        <TrangThaiTai dangTai={!hs && !loi} loi={loi}>
          <TableContainer sx={{ maxHeight: 480 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Mã HS</TableCell>
                  <TableCell>Họ và tên</TableCell>
                  <TableCell align="right">Mã cá nhân</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {hs?.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>{h.maHs}</TableCell>
                    <TableCell>{h.hoTen}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{h.maCaNhan}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TrangThaiTai>
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Đóng</Button>
        <Button variant="contained" disabled={!hs} onClick={() => print()} sx={{ background: NEN_DAU }}>In</Button>
      </DialogActions>
    </Dialog>
  );
}
