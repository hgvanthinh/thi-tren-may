// Hộp nhận lớp / bộ câu hỏi GVĐM gửi sang (nút "Thi trên máy" bên GVĐM). Giáo viên xem trước, sửa tên, xác nhận rồi mới lưu.
import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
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
import { cauLoi } from '../../../core/utils/loi';
import { chuyenDe, chuyenLop, namHocTheoNgay, type GoiGvdm } from '../../../features/nhan-gvdm';
import { taoLop, LOP_TOI_DA } from '../../../features/lop-hoc';
import { taoDeGvdm } from '../../../features/kho-de';
import { HopXacNhan, LOI_GV, baoNhanh } from '../chung';
import { MAU, NEN_DAU } from '../chuDe';

interface Props {
  gvId: string;
  goi: GoiGvdm;
  onDong(): void;
  /** Lưu xong: chuyển sang trang có thứ vừa lưu ('lop' hoặc 'de'). */
  onDaLuu(trang: 'lop' | 'de'): void;
}

export function HopNhanGvdm(p: Props) {
  return 'lop' in p.goi ? <NhanLop {...p} lop={p.goi.lop} /> : <NhanDe {...p} de={p.goi.de} />;
}

function NhanLop({ gvId, lop, onDong, onDaLuu }: Props & { lop: Extract<GoiGvdm, { lop: unknown }>['lop'] }) {
  const doi = useMemo(() => chuyenLop(lop), [lop]);
  const [ten, setTen] = useState(doi.ten);
  const [namHoc, setNamHoc] = useState(() => namHocTheoNgay(new Date()));
  const [xacNhan, setXacNhan] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);
  const n = doi.hocSinh.length;
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);
  const quaNhieu = n > LOP_TOI_DA;

  return (
    <Dialog open onClose={dangLuu ? undefined : onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Nhận lớp từ Giáo viên Đổi mới</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField label="Tên lớp" value={ten} autoFocus onChange={(e) => setTen(e.target.value)} error={!ten.trim()} slotProps={{ htmlInput: { maxLength: 50 } }} />
            <TextField label="Năm học" value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" error={!namHocDung} />
          </Stack>
          <Alert severity="info">
            Lớp bên Giáo viên Đổi mới chỉ có họ tên nên Mã HS được đánh tự động theo thứ tự (HS001, HS002…). Mã HS cũng là số báo danh học sinh dùng để vào thi.
          </Alert>
          {n === 0 && <Alert severity="error">Lớp gửi sang không có học sinh nào.</Alert>}
          {quaNhieu && <Alert severity="warning">Một lớp tối đa {LOP_TOI_DA} học sinh.</Alert>}
          <TableContainer sx={{ maxHeight: 320 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Mã HS</TableCell>
                  <TableCell>Họ và tên</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {doi.hocSinh.map((h) => (
                  <TableRow key={h.ma_hs}>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{h.ma_hs}</TableCell>
                    <TableCell>{h.ho_ten}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Bỏ qua</Button>
        <Button variant="contained" disabled={!n || quaNhieu || !namHocDung || !ten.trim()} onClick={() => setXacNhan(true)} sx={{ background: NEN_DAU }}>
          Lưu lớp ({n} em)
        </Button>
      </DialogActions>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu lớp ${ten.trim()} với ${n} học sinh?`}
          nutDongY="Lưu lớp"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(false)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoLop(gvId, ten.trim(), namHoc, { hocSinh: doi.hocSinh, loi: [] });
              baoNhanh(`Đã lưu lớp ${ten.trim()}`);
              onDaLuu('lop');
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(false);
            }
          }}
        >
          <Typography>Xem và in danh sách ở nút "Số báo danh" trên thẻ lớp.</Typography>
        </HopXacNhan>
      )}
    </Dialog>
  );
}

function NhanDe({ gvId, de, onDong, onDaLuu }: Props & { de: Extract<GoiGvdm, { de: unknown }>['de'] }) {
  const doi = useMemo(() => chuyenDe(de), [de]);
  const [ten, setTen] = useState(doi.ten || 'Đề từ Giáo viên Đổi mới');
  const [xacNhan, setXacNhan] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);
  const n = doi.noiDung.nhom[0].cau.length;
  const tongBo = doi.boQua.reduce((s, b) => s + b.so, 0);

  return (
    <Dialog open onClose={dangLuu ? undefined : onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Nhận đề từ Giáo viên Đổi mới</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField label="Tên đề" value={ten} autoFocus onChange={(e) => setTen(e.target.value)} error={!ten.trim()} slotProps={{ htmlInput: { maxLength: 200 } }} />
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            {Object.entries(doi.soCau).map(([dang, so]) => (
              <Chip key={dang} label={`${dang}: ${so} câu`} color="primary" variant="outlined" />
            ))}
          </Stack>
          {n === 0 ? (
            <Alert severity="error">Không câu nào dùng được trong đề thi.</Alert>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {de.cau.some((c) => c.diem !== undefined) ? 'Điểm theo đề gốc' : 'Điểm mặc định: trắc nghiệm 0,25 · đúng/sai 1 · trả lời ngắn 0,5'} (tổng{' '}
              {String(doi.tongDiem).replace('.', ',')}). Khi chấm, điểm quy về thang 10.
            </Typography>
          )}
          {tongBo > 0 && (
            <Alert severity="warning">
              Bỏ {tongBo} câu:
              <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
                {doi.boQua.map((b) => (
                  <li key={b.lyDo}>{b.lyDo}: {b.so}</li>
                ))}
              </ul>
            </Alert>
          )}
          {doi.tuLuan > 0 && (
            <Alert severity="info">{doi.tuLuan} câu tự luận không lên máy: học sinh làm trên giấy, giáo viên chấm tay rồi cộng điểm.</Alert>
          )}
          {doi.coCongThuc > 0 && (
            <Alert severity="info">{doi.coCongThuc} câu có công thức khó viết thành chữ thường: xem lại các câu này trước khi thi.</Alert>
          )}
          {doi.coMedia > 0 && (
            <Alert severity="info">{doi.coMedia} câu có ảnh/âm thanh bên Giáo viên Đổi mới: chỉ chuyển phần chữ. Xem lại các câu này trước khi thi.</Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Bỏ qua</Button>
        <Button variant="contained" disabled={!n || !ten.trim()} onClick={() => setXacNhan(true)} sx={{ background: NEN_DAU }}>
          Lưu đề ({n} câu)
        </Button>
      </DialogActions>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu đề "${ten.trim()}" với ${n} câu?`}
          nutDongY="Lưu đề"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(false)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoDeGvdm(gvId, ten.trim(), doi.noiDung);
              baoNhanh('Đã lưu đề');
              onDaLuu('de');
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(false);
            }
          }}
        >
          <Typography>Đề được lưu vào mục Đề kiểm tra. Xem trước ở đó để kiểm lại trước khi thi.</Typography>
        </HopXacNhan>
      )}
    </Dialog>
  );
}
export { NutLayTuGvdm } from './NutLayTuGvdm';
