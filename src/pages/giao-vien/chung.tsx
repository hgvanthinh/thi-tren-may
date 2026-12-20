// Mảnh giao diện dùng chung của các trang giáo viên (MUI): hộp xác nhận, thông báo nhanh, đầu trang, thẻ, trạng thái tải.
// Đầu trang và thẻ theo mẫu các trang công cụ của GVĐM (FeatureContentHeader, FeatureItemCard) để giáo viên thấy quen.
import { useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MAU, NEN_DAU } from './chuDe';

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
  /** Khoá nút đồng ý (ví dụ còn điều kiện chặn đang hiện trong hộp). */
  khoaDongY?: boolean;
  onDongY(): void;
  children?: ReactNode;
}) {
  return (
    <Dialog open onClose={p.dangLam ? undefined : p.onHuy} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: p.nguyHiem ? 'error.main' : MAU.chinh }}>{p.tieuDe}</DialogTitle>
      {p.children && <DialogContent>{p.children}</DialogContent>}
      <DialogActions>
        <Button onClick={p.onHuy} disabled={p.dangLam}>Huỷ</Button>
        <Button
          variant="contained"
          color={p.nguyHiem ? 'error' : 'primary'}
          onClick={p.onDongY}
          disabled={p.dangLam || p.khoaDongY}
          sx={p.nguyHiem ? undefined : { background: NEN_DAU }}
        >
          {p.dangLam ? 'Đang làm…' : p.nutDongY}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * Đầu trang: tiêu đề màu nhấn, dòng phụ, hàng nút bên dưới (như FeatureContentHeader của GVĐM).
 * `nutPhai`: nút nằm cùng hàng tiêu đề, sát phải (màn hẹp thì xuống dòng), đỡ tốn một hàng.
 */
export function DauTrang(p: { tieuDe: ReactNode; phu?: ReactNode; nut?: ReactNode; nutPhai?: ReactNode }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h1" component="h1" sx={{ color: MAU.chinh, fontSize: { xs: '1.2rem', sm: '1.5rem' } }}>{p.tieuDe}</Typography>
        {p.nutPhai && <Stack direction="row" spacing={1}>{p.nutPhai}</Stack>}
      </Stack>
      {p.phu && <Typography sx={{ mt: 0.25, fontSize: '0.88rem', color: '#6b7280' }}>{p.phu}</Typography>}
      {p.nut && <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>{p.nut}</Stack>}
    </Box>
  );
}

/** Khung một khối nội dung. `to`: khối chính của trang, hiện như đầu trang thay vì một thẻ. */
export function Khoi(p: { tieuDe?: ReactNode; phu?: ReactNode; nut?: ReactNode; children?: ReactNode; to?: boolean }) {
  if (p.to)
    return (
      <Box>
        {p.tieuDe && <DauTrang tieuDe={p.tieuDe} phu={p.phu} nut={p.nut} />}
        {p.children}
      </Box>
    );
  return (
    <Card sx={{ borderRadius: 3 }}>
      <CardContent sx={{ p: { xs: 2, md: 3 } }}>
        {(p.tieuDe || p.nut) && (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 2, justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}>
            <Box>
              {p.tieuDe && <Typography variant="h3" component="h2">{p.tieuDe}</Typography>}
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

/** Lưới thẻ tự xuống hàng, như danh sách lớp của GVĐM. */
export const LUOI_THE = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 2 } as const;

/**
 * Thẻ một mục (lớp, đề), gọn để một màn thấy được nhiều lớp: dải đầu có biểu tượng nhỏ + tên to + dòng nhãn/mô tả,
 * chip đỏ khi cần chú ý, nút chính to, hàng nút phụ.
 */
export function The(p: {
  ten: string;
  bieuTuong: string;
  nhan?: string;
  /** Chip đỏ nổi bật ở góc trên phải (ví dụ lớp đang có ca thi mở); có href thì bấm được. */
  chipNoiBat?: { chu: string; href?: string };
  nenAnh: string;
  moTa?: ReactNode;
  nutChinh: { chu: string; icon?: ReactNode; mau?: string; onClick(): void };
  nutPhu?: ReactNode;
}) {
  const mau = p.nutChinh.mau ?? NEN_DAU;
  return (
    <Card
      variant="outlined"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: p.chipNoiBat ? '#ef9a9a' : '#e3e6ee',
        transition: 'box-shadow .2s, border-color .2s',
        '&:hover': { boxShadow: '0 6px 14px rgba(102,126,234,0.15)', borderColor: MAU.chinh },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ px: 2, py: 1.5, background: p.nenAnh, alignItems: 'center' }}>
        <Box
          aria-hidden
          sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.8)', display: 'grid', placeItems: 'center', fontSize: '1.5rem' }}
        >
          {p.bieuTuong}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            component="h2"
            title={p.ten}
            sx={{ color: '#0d47a1', fontWeight: 800, fontSize: '1.35rem', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          >
            {p.ten}
          </Typography>
          {(p.nhan || p.moTa) && (
            <Typography variant="body2" sx={{ color: '#37474f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {p.nhan && <b>{p.nhan}</b>}
              {p.nhan && p.moTa && ' · '}
              {p.moTa}
            </Typography>
          )}
        </Box>
      </Stack>
      {p.chipNoiBat && (
        <Chip
          size="small"
          label={`● ${p.chipNoiBat.chu}`}
          {...(p.chipNoiBat.href ? { component: 'a', href: p.chipNoiBat.href, clickable: true } : {})}
          sx={{ mx: 2, mt: 1.5, alignSelf: 'flex-start', bgcolor: '#d32f2f', color: '#fff', fontWeight: 700, '&:hover': { bgcolor: '#b71c1c' } }}
        />
      )}
      <Box sx={{ px: 2, pt: 1.5, pb: p.nutPhu ? 0.5 : 2, mt: 'auto' }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={p.nutChinh.icon}
          onClick={p.nutChinh.onClick}
          sx={{ background: mau, fontWeight: 700, borderRadius: '8px', '&:hover': { background: mau, filter: 'brightness(0.92)' } }}
        >
          {p.nutChinh.chu}
        </Button>
      </Box>
      {p.nutPhu && <Stack direction="row" spacing={0.5} sx={{ px: 1, pb: 0.5, flexWrap: 'wrap' }}>{p.nutPhu}</Stack>}
    </Card>
  );
}

/** Màn trống: biểu tượng to, câu giải thích, nút làm việc đầu tiên. */
export function TrongRong(p: { bieuTuong: string; tieuDe: string; moTa?: string; nut?: ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 5 }}>
      <Box sx={{ fontSize: '3rem' }} aria-hidden>{p.bieuTuong}</Box>
      <Typography variant="h2" sx={{ mt: 1 }}>{p.tieuDe}</Typography>
      {p.moTa && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{p.moTa}</Typography>}
      {p.nut && <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 3, flexWrap: 'wrap', justifyContent: 'center' }}>{p.nut}</Stack>}
    </Box>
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
