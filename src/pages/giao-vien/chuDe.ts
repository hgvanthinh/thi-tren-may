// Giao diện trang giáo viên theo màu của Giáo viên Đổi mới (MUI), để giáo viên thấy quen.
// Trang học sinh KHÔNG dùng MUI (máy phòng máy yếu): xem pages/hoc-sinh/giao-dien.css.
import { createTheme } from '@mui/material/styles';

export const MAU = {
  chinh: '#667eea',
  dam: '#764ba2',
  nhan: '#2563eb',
  nen: '#f5f7fb',
} as const;

export const NEN_DAU = `linear-gradient(135deg, ${MAU.chinh} 0%, ${MAU.dam} 100%)`;
/** Nền tím của trang chủ GVĐM: dùng cho trang đăng nhập (chưa vào). */
export const NEN_TRANG_CHU = 'linear-gradient(135deg, #667eea 0%, #764ba2 40%, #f093fb 100%)';
/** Nền tối sau khung trắng, như các trang công cụ của GVĐM (Chấm bài trên giấy). */
export const NEN_TOI = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)';
/** Nút chính trên thẻ lớp ("Bắt đầu"), cùng màu nút "Quét" của GVĐM. */
export const NEN_NUT_XANH = 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)';
export const CAO_DAU = 64;

export const chuDe = createTheme({
  palette: {
    primary: { main: MAU.chinh, dark: MAU.dam, contrastText: '#fff' },
    secondary: { main: MAU.nhan },
    background: { default: MAU.nen, paper: '#fff' },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif",
    h1: { fontSize: '1.5rem', fontWeight: 700 },
    h2: { fontSize: '1.25rem', fontWeight: 700 },
    h3: { fontSize: '1.05rem', fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    // Nút ≥ 44px (constitution: ràng buộc giao diện), kể cả nút cỡ nhỏ.
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 44 } } },
    MuiToggleButton: { styleOverrides: { root: { minHeight: 44 } } },
    MuiCard: { defaultProps: { variant: 'outlined' } },
    MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
  },
});
