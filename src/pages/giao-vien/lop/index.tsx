// Trang Lớp và học sinh: tạo lớp bằng cách dán danh sách (Mã HS ⇥ Họ tên), app sinh mã cá nhân 4 số.
import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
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
import { docDanhSach, dsHocSinh, dsLop, taoLop, LOP_TOI_DA, type HocSinh, type KetQuaDoc, type Lop } from '../../../features/lop-hoc';
import { HopXacNhan, Khoi, LOI_GV, TrangThaiTai, baoNhanh } from '../chung';

const LOP_GIA = ['STT\tMã HS\tHọ và tên', '1\tHSGIA001\tNguyễn Văn An', '2\tHSGIA002\tTrần Thị Bình', '3\tHSGIA003\tLò Văn Chung', '4\tHSGIA004\tGiàng Thị Dung', '5\tHSGIA005\tMa Văn Em'].join('\n');

export function TrangLop({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<Lop[]>();
  const [loi, setLoi] = useState('');
  const [ten, setTen] = useState('8A');
  const [namHoc, setNamHoc] = useState('2026-2027');
  const [chu, setChu] = useState('');
  const [xacNhan, setXacNhan] = useState<KetQuaDoc>();
  const [dangLuu, setDangLuu] = useState(false);
  const [xem, setXem] = useState<{ lop: Lop; hs?: HocSinh[]; loi?: string }>();

  const tai = useCallback(() => dsLop(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  const doc = docDanhSach(chu);
  const quaNhieu = doc.hocSinh.length > LOP_TOI_DA;
  const moXem = async (lop: Lop) => {
    setXem({ lop });
    try {
      setXem({ lop, hs: await dsHocSinh(gvId, lop.id) });
    } catch (e) {
      setXem({ lop, loi: cauLoi(e, LOI_GV) });
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 6 }}>
        <Khoi to tieuDe="Lớp và học sinh" phu="Chỉ lưu Mã HS, Họ tên, Lớp và mã cá nhân 4 số. Dùng tên giả khi thử.">
          <Stack spacing={2}>
            <Stack direction="row" spacing={2}>
              <TextField label="Tên lớp" value={ten} onChange={(e) => setTen(e.target.value)} slotProps={{ htmlInput: { maxLength: 50 } }} />
              <TextField
                label="Năm học"
                value={namHoc}
                onChange={(e) => setNamHoc(e.target.value)}
                placeholder="2026-2027"
                error={!/^\d{4}-\d{4}$/.test(namHoc)}
              />
            </Stack>
            <TextField
              label="Danh sách (dán từ Excel: Mã HS, Họ tên)"
              value={chu}
              onChange={(e) => setChu(e.target.value)}
              placeholder={'HS001\tNguyễn Văn An'}
              multiline
              minRows={6}
              maxRows={16}
            />
            <Stack direction="row" spacing={1}>
              <Button variant="outlined" onClick={() => setChu(LOP_GIA)}>Điền lớp giả 5 em</Button>
              <Button
                variant="contained"
                disabled={!doc.hocSinh.length || doc.loi.length > 0 || quaNhieu || !/^\d{4}-\d{4}$/.test(namHoc) || !ten.trim()}
                onClick={() => setXacNhan(doc)}
              >
                Lưu lớp ({doc.hocSinh.length} em)
              </Button>
            </Stack>
            {quaNhieu && <Alert severity="warning">Một lớp tối đa {LOP_TOI_DA} học sinh.</Alert>}
            {doc.loi.map((l) => (
              <Alert key={l.dong} severity="error">Dòng {l.dong}: {l.lyDo}</Alert>
            ))}
          </Stack>
        </Khoi>
      </Grid>
      <Grid size={{ xs: 12, lg: 6 }}>
        <Khoi tieuDe="Lớp của tôi">
          <TrangThaiTai dangTai={!ds && !loi} loi={loi} trong={ds?.length === 0 && 'Chưa có lớp nào.'}>
            <List disablePadding>
              {ds?.map((l) => (
                <ListItemButton key={l.id} selected={xem?.lop.id === l.id} onClick={() => moXem(l)} sx={{ borderRadius: 2 }}>
                  <ListItemText primary={<b>{l.ten}</b>} secondary={`Năm học ${l.namHoc}`} />
                  <Chip size="small" label={`${l.soHs} em`} sx={{ mr: 1 }} />
                  <Typography variant="body2" color="primary">Xem mã</Typography>
                </ListItemButton>
              ))}
            </List>
          </TrangThaiTai>
          {xem && (
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="h3" component="h3">Lớp {xem.lop.ten}: mã cá nhân để phát cho học sinh</Typography>
                {xem.hs && <Button size="small" onClick={() => print()}>In</Button>}
              </Stack>
              <TrangThaiTai dangTai={!xem.hs && !xem.loi} loi={xem.loi}>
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
                      {xem.hs?.map((h) => (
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
            </Box>
          )}
        </Khoi>
      </Grid>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu lớp ${ten} với ${xacNhan.hocSinh.length} học sinh?`}
          nutDongY="Lưu lớp"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(undefined)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoLop(gvId, ten.trim(), namHoc, xacNhan);
              baoNhanh('Đã lưu lớp');
              setChu('');
              tai();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
            }
            setDangLuu(false);
            setXacNhan(undefined);
          }}
        >
          <Typography>App sẽ sinh mã cá nhân 4 số cho từng em. Xem và phát mã ở danh sách lớp.</Typography>
        </HopXacNhan>
      )}
    </Grid>
  );
}
