// Mảnh giao diện dùng chung của các trang giáo viên (MUI): hộp xác nhận, thông báo nhanh, khung trang, trạng thái tải.
import { useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

/** Câu lỗi riêng của trang giáo viên (thay câu dành cho học sinh). */
export const LOI_GV = { MAT_MANG: 'Mất mạng hoặc máy chủ chưa trả lời. Kiểm tra mạng rồi thử lại.' };

// ---- Thông báo nhanh: gọi baoNhanh() ở bất kỳ đâu, <ThongBao/> đặt một lần ở khung trang. ----
const nghe = new Set<(s: string) => void>();
export function baoNhanh(s: string) {
  nghe.forEach((f) => f(s));
}
export function ThongBao() {
  const [chu, setChu] = useState<string>();
  useEffect(() => {
    const f = (s: string) => setChu(s);
    nghe.add(f);
    return () => {
      nghe.delete(f);
    };
  }, []);
  return (
    <Snackbar
      open={!!chu}
      message={chu}
      autoHideDuration={4000}
      onClose={() => setChu(undefined)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    />
  );
}

export function HopXacNhan(p: {
  tieuDe: string;
  nutDongY: string;
  dangLam?: boolean;
  nguyHiem?: boolean;
  onHuy(): void;
  onDongY(): void;
  children?: ReactNode;
}) {
  return (
    <Dialog open onClose={p.dangLam ? undefined : p.onHuy} maxWidth="xs" fullWidth>
      <DialogTitle>{p.tieuDe}</DialogTitle>
      {p.children && <DialogContent>{p.children}</DialogContent>}
      <DialogActions>
        <Button onClick={p.onHuy} disabled={p.dangLam}>Huỷ</Button>
        <Button variant="contained" color={p.nguyHiem ? 'error' : 'primary'} onClick={p.onDongY} disabled={p.dangLam}>
          {p.dangLam ? 'Đang làm…' : p.nutDongY}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Khung một khối nội dung: tiêu đề, dòng phụ, nút bên phải. */
export function Khoi(p: { tieuDe?: ReactNode; phu?: ReactNode; nut?: ReactNode; children?: ReactNode; to?: boolean }) {
  return (
    <Card sx={{ borderRadius: 3 }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        {(p.tieuDe || p.nut) && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2, justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}>
            <Box>
              {p.tieuDe && <Typography variant={p.to ? 'h1' : 'h3'} component={p.to ? 'h1' : 'h2'}>{p.tieuDe}</Typography>}
              {p.phu && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{p.phu}</Typography>}
            </Box>
            {p.nut && <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>{p.nut}</Stack>}
          </Stack>
        )}
        {p.children}
      </CardContent>
    </Card>
  );
}

export function TrangThaiTai(p: { dangTai: boolean; loi?: string; trong?: string | false; children: ReactNode }) {
  if (p.loi) return <Alert severity="error">{p.loi}</Alert>;
  if (p.dangTai)
    return (
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', py: 2, color: 'text.secondary' }}>
        <CircularProgress size={18} />
        <Typography variant="body2">Đang tải…</Typography>
      </Stack>
    );
  if (p.trong) return <Typography color="text.secondary" sx={{ py: 1 }}>{p.trong}</Typography>;
  return <>{p.children}</>;
}

export function ChuaChonCa({ tieuDe }: { tieuDe: string }) {
  return (
    <Khoi tieuDe={tieuDe} to>
      <Typography color="text.secondary">
        Chọn một ca ở trang <a href="#ca-thi">Mở ca thi</a>.
      </Typography>
    </Khoi>
  );
}
