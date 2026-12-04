// Trang Mở ca thi: chọn đề + lớp + cài đặt → hàm moCa đóng băng đề ở máy chủ, trả mã phòng.
import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Grid from '@mui/material/Grid';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { cauLoi } from '../../../core/utils/loi';
import { dsDe, type DeCuaToi } from '../../../features/kho-de';
import { dsLop, type Lop } from '../../../features/lop-hoc';
import { dsCa, moCa, type CaThi } from '../../../features/ca-thi';
import type { MoCaRa } from '../../../core/types/api';
import { HopXacNhan, Khoi, LOI_GV, TrangThaiTai } from '../chung';
import { NEN_DAU } from '../chuDe';

export function TrangCaThi({ gvId }: { gvId: string }) {
  const [de, setDe] = useState<DeCuaToi[]>();
  const [lop, setLop] = useState<Lop[]>();
  const [ca, setCa] = useState<CaThi[]>();
  const [loi, setLoi] = useState('');
  const [chon, setChon] = useState({ de: '', lop: '', phut: 45, khoaSau: 3, soLanNghe: 2, choXemDiem: false });
  const [hoi, setHoi] = useState(false);
  const [dangMo, setDangMo] = useState(false);
  const [loiMo, setLoiMo] = useState('');
  const [moi, setMoi] = useState<MoCaRa>();

  const tai = useCallback(() => {
    Promise.all([dsDe(gvId), dsLop(gvId), dsCa(gvId)]).then(
      ([d, l, c]) => {
        setDe(d);
        setLop(l);
        setCa(c);
        setChon((x) => ({ ...x, de: x.de || d[0]?.id || '', lop: x.lop || l[0]?.id || '' }));
      },
      (e) => setLoi(cauLoi(e, LOI_GV)),
    );
  }, [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  const mo = async () => {
    setDangMo(true);
    setLoiMo('');
    try {
      setMoi(await moCa({ deId: chon.de, lopId: chon.lop, thoiLuongPhut: chon.phut, khoaSau: chon.khoaSau, soLanNghe: chon.soLanNghe, choXemDiem: chon.choXemDiem }));
      tai();
    } catch (e) {
      setLoiMo(cauLoi(e, LOI_GV));
    }
    setDangMo(false);
    setHoi(false);
  };

  const phutHopLe = chon.phut >= 5 && chon.phut <= 240;

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 6 }}>
        <Khoi to tieuDe="Mở ca thi">
          <TrangThaiTai dangTai={!de && !loi} loi={loi} trong={(de?.length === 0 || lop?.length === 0) && 'Cần có ít nhất một đề và một lớp trước.'}>
            <Stack spacing={2}>
              <TextField select label="Đề" value={chon.de} onChange={(e) => setChon({ ...chon, de: e.target.value })}>
                {de?.map((d) => <MenuItem key={d.id} value={d.id}>{d.ten}</MenuItem>)}
              </TextField>
              <TextField select label="Lớp" value={chon.lop} onChange={(e) => setChon({ ...chon, lop: e.target.value })}>
                {lop?.map((l) => <MenuItem key={l.id} value={l.id}>{l.ten} ({l.soHs} em)</MenuItem>)}
              </TextField>
              <Stack direction="row" spacing={2}>
                <TextField
                  type="number"
                  label="Thời gian (phút)"
                  value={chon.phut}
                  error={!phutHopLe}
                  helperText={!phutHopLe ? 'Từ 5 đến 240 phút' : ' '}
                  onChange={(e) => setChon({ ...chon, phut: Number(e.target.value) })}
                  slotProps={{ htmlInput: { min: 5, max: 240 } }}
                />
                <TextField
                  type="number"
                  label="Số lần được nghe"
                  value={chon.soLanNghe}
                  helperText=" "
                  onChange={(e) => setChon({ ...chon, soLanNghe: Math.max(0, Math.min(5, Number(e.target.value))) })}
                  slotProps={{ htmlInput: { min: 0, max: 5 } }}
                />
              </Stack>
              <Box>
                <FormLabel component="legend" sx={{ mb: 1 }}>Học sinh rời màn hình</FormLabel>
                <ToggleButtonGroup exclusive size="small" color="primary" value={chon.khoaSau} onChange={(_, v) => v !== null && setChon({ ...chon, khoaSau: v })}>
                  <ToggleButton value={3}>Khoá sau 3 lần</ToggleButton>
                  <ToggleButton value={5}>Khoá sau 5 lần</ToggleButton>
                  <ToggleButton value={0}>Chỉ cảnh báo</ToggleButton>
                </ToggleButtonGroup>
              </Box>
              <FormControlLabel
                control={<Switch checked={chon.choXemDiem} onChange={(e) => setChon({ ...chon, choXemDiem: e.target.checked })} />}
                label="Cho học sinh xem điểm sau khi nộp"
              />
              <Button size="large" variant="contained" disabled={!chon.de || !chon.lop || !phutHopLe} onClick={() => setHoi(true)}>
                Mở ca thi
              </Button>
              {loiMo && <Alert severity="error">{loiMo}</Alert>}
            </Stack>
          </TrangThaiTai>
          {moi && (
            <Box sx={{ mt: 3, p: 3, textAlign: 'center', borderRadius: 3, color: '#fff', background: NEN_DAU }}>
              <Typography sx={{ opacity: 0.9 }}>Mã phòng (đọc cho học sinh, vào trang thi.html)</Typography>
              <Typography sx={{ fontSize: 56, fontWeight: 800, letterSpacing: 8, fontFamily: 'monospace' }}>{moi.maPhong}</Typography>
              <Button variant="contained" color="inherit" sx={{ color: 'primary.dark' }} href={'#theo-doi/' + moi.caId}>
                Mở theo dõi phòng thi
              </Button>
            </Box>
          )}
        </Khoi>
      </Grid>
      <Grid size={{ xs: 12, lg: 6 }}>
        <Khoi tieuDe="Các ca gần đây">
          <TrangThaiTai dangTai={!ca && !loi} trong={ca?.length === 0 && 'Chưa có ca nào.'}>
            <List disablePadding>
              {ca?.map((c) => (
                <ListItem
                  key={c.id}
                  divider
                  secondaryAction={
                    <Stack direction="row" spacing={1}>
                      <Button size="small" variant="outlined" href={'#theo-doi/' + c.id}>Theo dõi</Button>
                      <Button size="small" variant="outlined" href={'#ket-qua/' + c.id}>Điểm</Button>
                    </Stack>
                  }
                  sx={{ pr: 22 }}
                >
                  <Chip size="small" color={c.trangThai === 'mo' ? 'success' : 'default'} label={c.trangThai === 'mo' ? 'Mở' : 'Xong'} sx={{ mr: 1.5 }} />
                  <ListItemText primary={<b>{c.ten}</b>} secondary={`Mã phòng ${c.maPhong} · ${new Date(c.batDau).toLocaleString('vi-VN')}`} />
                </ListItem>
              ))}
            </List>
          </TrangThaiTai>
        </Khoi>
      </Grid>
      {hoi && (
        <HopXacNhan tieuDe="Mở ca thi?" nutDongY="Mở ca" dangLam={dangMo} onHuy={() => setHoi(false)} onDongY={mo}>
          <Typography>
            Đề sẽ được đóng băng: sửa đề gốc sau đó không làm đổi đề của ca này. Giờ bắt đầu tính từ bây giờ ({chon.phut} phút).
          </Typography>
        </HopXacNhan>
      )}
    </Grid>
  );
}
