// Khung trang giáo viên (MUI, màu GVĐM): kiểm đăng nhập, thanh bên, điều hướng bằng #hash (không thêm thư viện router).
import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import Alert from '@mui/material/Alert';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import PlayCircleOutline from '@mui/icons-material/PlayCircleOutline';
import DesktopWindowsOutlined from '@mui/icons-material/DesktopWindowsOutlined';
import InsertChartOutlined from '@mui/icons-material/InsertChartOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import Google from '@mui/icons-material/Google';
import { useGiaoVien, dangNhapGoogle, dangXuat } from '../../features/dang-nhap';
import { daCauHinh } from '../../core/services/firebase';
import { cauLoi } from '../../core/utils/loi';
import { chuDe, NEN_DAU } from './chuDe';
import { LOI_GV, ThongBao } from './chung';
import { TrangDe } from './de';
import { TrangLop } from './lop';
import { TrangCaThi } from './ca-thi';
import { TrangTheoDoi } from './theo-doi';
import { TrangKetQua } from './ket-qua';

const MUC = [
  ['de', <AssignmentOutlined key="de" />, 'Đề kiểm tra'],
  ['lop', <GroupsOutlined key="lop" />, 'Lớp và học sinh'],
  ['ca-thi', <PlayCircleOutline key="ca" />, 'Mở ca thi'],
  ['theo-doi', <DesktopWindowsOutlined key="td" />, 'Theo dõi phòng thi'],
  ['ket-qua', <InsertChartOutlined key="kq" />, 'Kết quả và điểm'],
] as const;

const RONG_BEN = 248;

function useHash(): [string, string | undefined] {
  const doc = () => location.hash.slice(1).split('/');
  const [h, setH] = useState(doc);
  useEffect(() => {
    const doi = () => setH(doc());
    addEventListener('hashchange', doi);
    return () => removeEventListener('hashchange', doi);
  }, []);
  return [h[0] || 'de', h[1]];
}

export function GiaoVienApp() {
  return (
    <ThemeProvider theme={chuDe}>
      <CssBaseline />
      <NoiDung />
      <ThongBao />
    </ThemeProvider>
  );
}

function NoiDung() {
  const gv = useGiaoVien();
  const [trang, thamSo] = useHash();
  const rong = useMediaQuery(chuDe.breakpoints.up('md'));
  const [moBen, setMoBen] = useState(false);

  if (!daCauHinh) return <ChuaCauHinh />;
  if (gv === undefined)
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  if (!gv) return <DangNhap />;

  const ben = (
    <Box sx={{ width: RONG_BEN }} role="navigation" aria-label="Mục của giáo viên">
      <Toolbar />
      <List sx={{ px: 1 }}>
        {MUC.map(([k, ic, ten]) => (
          <ListItemButton
            key={k}
            component="a"
            href={'#' + k}
            selected={k === trang}
            aria-current={k === trang ? 'page' : undefined}
            onClick={() => setMoBen(false)}
            sx={{ borderRadius: 2, mb: 0.5, '&.Mui-selected': { bgcolor: 'rgba(102,126,234,.12)', color: 'primary.dark' } }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'inherit' }}>{ic}</ListItemIcon>
            <ListItemText primary={ten} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" elevation={0} sx={{ background: NEN_DAU, zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          {!rong && (
            <IconButton color="inherit" edge="start" aria-label="Mở menu" onClick={() => setMoBen(true)} sx={{ mr: 1 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h6" component="div" sx={{ fontWeight: 700, flexGrow: 1 }}>
            Thi trên máy
            <Typography component="span" sx={{ ml: 1.5, opacity: 0.85, display: { xs: 'none', sm: 'inline' } }}>
              · Kiểm tra định kì trong phòng máy
            </Typography>
          </Typography>
          <Typography sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>{gv.ten}</Typography>
          <Button color="inherit" variant="outlined" size="small" onClick={() => dangXuat()}>Đăng xuất</Button>
        </Toolbar>
      </AppBar>
      <Drawer
        variant={rong ? 'permanent' : 'temporary'}
        open={rong || moBen}
        onClose={() => setMoBen(false)}
        sx={{ width: RONG_BEN, flexShrink: 0, '& .MuiDrawer-paper': { width: RONG_BEN, boxSizing: 'border-box', borderRight: '1px solid', borderColor: 'divider' } }}
      >
        {ben}
      </Drawer>
      <Box component="main" sx={{ flexGrow: 1, p: { xs: 1.5, md: 3 }, minWidth: 0 }}>
        <Toolbar />
        {trang === 'de' && <TrangDe gvId={gv.id} />}
        {trang === 'lop' && <TrangLop gvId={gv.id} />}
        {trang === 'ca-thi' && <TrangCaThi gvId={gv.id} />}
        {trang === 'theo-doi' && <TrangTheoDoi gvId={gv.id} caId={thamSo} />}
        {trang === 'ket-qua' && <TrangKetQua gvId={gv.id} caId={thamSo} />}
      </Box>
    </Box>
  );
}

function KhungGiua({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: NEN_DAU, p: 2 }}>
      <Card sx={{ maxWidth: 420, width: '100%', borderRadius: 4 }} variant="elevation" elevation={8}>
        <CardContent sx={{ p: 4 }}>{children}</CardContent>
      </Card>
    </Box>
  );
}

function DangNhap() {
  const [dangVao, setDangVao] = useState(false);
  const [loi, setLoi] = useState('');
  return (
    <KhungGiua>
      <Typography variant="h1" gutterBottom>Thi trên máy</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Đăng nhập bằng tài khoản Giáo viên Đổi mới (Google). Không cần đăng ký riêng.
      </Typography>
      <Button
        fullWidth
        size="large"
        variant="contained"
        startIcon={dangVao ? <CircularProgress size={18} color="inherit" /> : <Google />}
        disabled={dangVao}
        onClick={async () => {
          setDangVao(true);
          setLoi('');
          try {
            await dangNhapGoogle();
          } catch (e) {
            setLoi(cauLoi(e, LOI_GV));
            setDangVao(false);
          }
        }}
      >
        {dangVao ? 'Đang đăng nhập…' : 'Đăng nhập với Google'}
      </Button>
      {loi && <Alert severity="error" sx={{ mt: 2 }}>{loi}</Alert>}
    </KhungGiua>
  );
}

function ChuaCauHinh() {
  return (
    <KhungGiua>
      <Typography variant="h1" gutterBottom>Chưa nối máy chủ</Typography>
      <Typography>
        Tạo tệp <code>.env.local</code> theo <code>.env.example</code> (cấu hình web của project Firebase Thi trên máy và của GVĐM), rồi chạy lại.
      </Typography>
    </KhungGiua>
  );
}
