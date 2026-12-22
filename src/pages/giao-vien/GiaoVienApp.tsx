// Khung trang giáo viên (MUI, màu GVĐM): kiểm đăng nhập, thanh bên, điều hướng bằng #hash (không thêm thư viện router).
// Bố cục theo trang Chấm bài trên giấy của GVĐM: đầu trang trắng, nền tối, thanh bên trắng có biểu tượng, khung nội dung trắng.
import { useEffect, useState, type ReactNode } from 'react';
import { ThemeProvider, type SxProps, type Theme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import Alert from '@mui/material/Alert';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Computer from '@mui/icons-material/Computer';
import Google from '@mui/icons-material/Google';
import School from '@mui/icons-material/School';
import { useGiaoVien, dangNhapGoogle, dangXuat, ghiNhoDongYTruocDangNhap, useDongY } from '../../features/dang-nhap';
import { TRANG_BAO_MAT, TRANG_DIEU_KHOAN } from '../../core/constants/dieuKhoan';
import { daCauHinh } from '../../core/services/firebase';
import { cauLoi } from '../../core/utils/loi';
import { CAO_DAU, MAU, NEN_DAU, NEN_TOI, NEN_TRANG_CHU, chuDe } from './chuDe';
import { LOI_GV, ThongBao } from './chung';
import { TrangDe } from './de';
import { TrangLop } from './lop';
import { DanhSachCa } from './ca-thi';
import { TrangTheoDoi } from './theo-doi';
import { TrangKetQua } from './ket-qua';
import { HopNhanGvdm } from './nhan-gvdm';
import { NutHuongDan } from './HuongDan';
import { useGoiTuGvdm } from '../../features/nhan-gvdm';

/** Mục thanh bên: [hash, biểu tượng, tên]. Lớp học đứng đầu: giáo viên bấm "Bắt đầu" trên thẻ lớp để mở ca thi. */
const MUC = [
  ['lop', '🏫', 'Lớp học'],
  ['de', '📋', 'Đề kiểm tra'],
  ['ket-qua', '📊', 'Ca thi và kết quả'],
] as const;

/** Hash cũ hoặc trang con → mục sáng trên thanh bên. */
const MUC_CUA: Record<string, string> = { 'ca-thi': 'lop', 'theo-doi': 'ket-qua' };

function useHash(): [string, string | undefined, string | undefined] {
  const doc = () => location.hash.slice(1).split('/');
  const [h, setH] = useState(doc);
  useEffect(() => {
    const doi = () => setH(doc());
    addEventListener('hashchange', doi);
    return () => removeEventListener('hashchange', doi);
  }, []);
  return [h[0] || 'lop', h[1], h[2]];
}

/** Khi in: ẩn trang, chỉ in hộp thoại đang mở (bảng mã cá nhân). */
const IN_HOP_THOAI = (
  <GlobalStyles
    styles={{
      '@media print': {
        '#app': { display: 'none' },
        '.MuiBackdrop-root, .MuiDialogActions-root': { display: 'none' },
        '.MuiDialog-container': { position: 'static', height: 'auto', display: 'block' },
        '.MuiDialog-paper': { boxShadow: 'none', maxHeight: 'none', margin: 0, maxWidth: 'none', width: '100%' },
        '.MuiDialogContent-root, .MuiTableContainer-root': { overflow: 'visible', maxHeight: 'none' },
      },
    }}
  />
);

export function GiaoVienApp() {
  return (
    <ThemeProvider theme={chuDe}>
      <CssBaseline />
      {IN_HOP_THOAI}
      <NoiDung />
      <ThongBao />
    </ThemeProvider>
  );
}

function NoiDung() {
  const gv = useGiaoVien();
  const [trang, thamSo, phu] = useHash();
  // Gói GVĐM gửi sang (nút "Thi trên máy" bên GVĐM): nghe ngay từ đầu, kể cả khi chưa đăng nhập.
  const nhan = useGoiTuGvdm();
  // Đổi key của khung nội dung = tải lại trang đang mở sau khi lưu thứ nhận từ GVĐM.
  const [lanTai, setLanTai] = useState(0);

  if (!daCauHinh) return <ChuaCauHinh />;
  if (gv === undefined)
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', background: NEN_TRANG_CHU }}>
        <CircularProgress sx={{ color: '#fff' }} />
      </Box>
    );
  if (!gv) return <DangNhap coGoiGvdm={!!nhan.goi} />;

  const sang = MUC_CUA[trang] ?? trang;

  return (
    <ChoDongY key={gv.id} gvId={gv.id}>
    <Box sx={{ minHeight: '100vh', background: NEN_TOI, pt: `${CAO_DAU}px` }}>
      <DauTrang>
        <Typography sx={{ mr: 2, display: { xs: 'none', md: 'block' }, color: '#5a6c7d', fontWeight: 600 }}>{gv.ten}</Typography>
        <Button variant="outlined" size="small" onClick={() => dangXuat()}>Đăng xuất</Button>
      </DauTrang>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, maxWidth: 1600, mx: 'auto', minHeight: `calc(100vh - ${CAO_DAU}px)` }}>
        <ThanhBen sang={sang} />
        {/* pb trên điện thoại: chừa chỗ cho nút "Học sinh vào thi" nổi ở góc dưới. */}
        <Box key={lanTai} component="main" sx={{ flex: 1, minWidth: 0, bgcolor: 'rgba(255,255,255,0.98)', p: { xs: 2, md: 4 }, pb: { xs: 12, md: 4 } }}>
          {nhan.loi && <Alert severity="error" onClose={nhan.xong} sx={{ mb: 2 }}>{nhan.loi}</Alert>}
          {trang === 'de' && <TrangDe gvId={gv.id} deId={thamSo} che={phu} />}
          {(trang === 'lop' || trang === 'ca-thi') && <TrangLop gvId={gv.id} />}
          {trang === 'theo-doi' && (thamSo ? <TrangTheoDoi gvId={gv.id} caId={thamSo} /> : <DanhSachCa gvId={gv.id} />)}
          {trang === 'ket-qua' && (thamSo ? <TrangKetQua gvId={gv.id} caId={thamSo} /> : <DanhSachCa gvId={gv.id} />)}
        </Box>
        {nhan.goi && (
          <HopNhanGvdm
            key={nhan.lan}
            gvId={gv.id}
            goi={nhan.goi}
            onDong={nhan.xong}
            onDaLuu={(t) => {
              nhan.xong();
              location.hash = t;
              setLanTai((x) => x + 1);
            }}
          />
        )}
      </Box>
      <NutHocSinhVaoThi sx={{ position: 'fixed', left: 16, bottom: 16, zIndex: 'speedDial', minHeight: 56, px: 3, fontSize: '1.15rem' }} />
    </Box>
    </ChoDongY>
  );
}

/** Nút to, màu xanh lá (khác tím của nút giáo viên) đưa sang trang học sinh /hs/. */
function NutHocSinhVaoThi({ sx }: { sx: SxProps<Theme> }) {
  return (
    <Button
      component="a"
      href="/hs/"
      variant="contained"
      size="large"
      startIcon={<Computer />}
      sx={[
        {
          fontWeight: 800,
          whiteSpace: 'nowrap',
          borderRadius: '12px',
          color: '#fff',
          bgcolor: '#16a34a',
          boxShadow: '0 6px 18px rgba(22,163,74,0.45)',
          '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: 26 },
          '&:hover': { bgcolor: '#15803d', boxShadow: '0 8px 22px rgba(22,163,74,0.55)' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      Học sinh vào thi
    </Button>
  );
}

/** Thanh bên như FeatureSidebar của GVĐM: tên app, các mục có biểu tượng, mục đang mở tô màu GVĐM. */
function ThanhBen({ sang }: { sang: string }) {
  return (
    <Box
      component="nav"
      aria-label="Mục của giáo viên"
      sx={{
        width: { md: 280 },
        flexShrink: 0,
        bgcolor: 'rgba(255,255,255,0.95)',
        boxShadow: '2px 0 10px rgba(0,0,0,0.1)',
        p: { xs: 1.5, md: '2rem 1rem' },
        // Chừa chỗ dưới cùng cho nút "Học sinh vào thi" nổi ở góc dưới bên trái.
        pb: { md: 12 },
        position: { md: 'sticky' },
        top: { md: CAO_DAU },
        alignSelf: { md: 'flex-start' },
        maxHeight: { md: `calc(100vh - ${CAO_DAU}px)` },
        overflowY: { md: 'auto' },
      }}
    >
      <Typography component="h2" sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'center', fontSize: '1.25rem', fontWeight: 700, color: '#1f2937', mb: 1.5 }}>
        Phòng Thi Đổi Mới
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'row', md: 'column' }, gap: 1, flexWrap: 'wrap', mb: { md: 1.5 } }}>
        {MUC.map(([k, ic, ten]) => {
          const dangMo = k === sang;
          return (
            <Box
              key={k}
              component="a"
              href={'#' + k}
              aria-current={dangMo ? 'page' : undefined}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                minHeight: 44,
                px: 2,
                py: 1.25,
                flex: { xs: '1 1 auto', md: 'none' },
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '0.95rem',
                fontWeight: dangMo ? 600 : 500,
                color: dangMo ? '#fff' : '#374151',
                background: dangMo ? NEN_DAU : '#f8f9fa',
                transition: 'all .2s',
                '&:hover': dangMo ? undefined : { background: '#e9ecef', transform: 'translateX(3px)' },
              }}
            >
              <Box component="span" sx={{ fontSize: '1.2rem' }} aria-hidden>{ic}</Box>
              <span>{ten}</span>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <GhiChuHocSinh />
        <ThongBaoMienPhi />
      </Box>
    </Box>
  );
}

/** Đầu trang trắng như Header của GVĐM: tên app chữ gradient, khẩu hiệu, viền dưới gradient. */
function DauTrang({ children }: { children?: ReactNode }) {
  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        bgcolor: 'rgba(255,255,255,0.98)',
        color: 'text.primary',
        boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
        borderBottom: '3px solid transparent',
        borderImage: `linear-gradient(90deg, ${MAU.chinh}, ${MAU.dam}, #f093fb) 1`,
      }}
    >
      <Toolbar sx={{ minHeight: { xs: CAO_DAU - 3 }, maxWidth: 1600, width: '100%', mx: 'auto' }}>
        <Typography
          component="div"
          sx={{ fontWeight: 800, fontSize: '1.3rem', background: NEN_DAU, backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' }}
        >
          Phòng Thi Đổi Mới
        </Typography>
        <Typography sx={{ ml: 1.5, pl: 1.5, borderLeft: '2px solid #e0e0e0', fontWeight: 600, color: '#7f8c8d', display: { xs: 'none', sm: 'block' }, flexGrow: 1 }}>
          Kiểm tra định kì trong phòng máy
        </Typography>
        <Box sx={{ flexGrow: { xs: 1, sm: 0 } }} />
        <NutHuongDan />
        {children}
      </Toolbar>
    </AppBar>
  );
}

function GhiChuHocSinh() {
  return (
    <Box sx={{ p: '10px 14px', bgcolor: '#f5f5f5', borderRadius: '6px', borderLeft: '3px solid', borderLeftColor: MAU.chinh, fontSize: '0.85rem', color: '#555' }}>
      🖥️ Học sinh không cần tài khoản: mở trang <b>{location.host}/hs</b> rồi nhập mã phòng.
    </Box>
  );
}

/** Thông báo nổi bật cuối thanh bên: miễn phí, đang hoàn thiện, người liên hệ. */
function ThongBaoMienPhi() {
  return (
    <Box sx={{ mt: 2, p: 2, borderRadius: '12px', background: NEN_DAU, color: '#fff', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
      <Typography sx={{ fontSize: '1.15rem', fontWeight: 800, mb: 1 }}>🎁 Hoàn toàn miễn phí</Typography>
      <Typography sx={{ fontSize: '0.95rem', fontWeight: 500, mb: 1.5 }}>
        Sản phẩm đang trong quá trình hoàn thiện. Có vấn đề gì, xin liên hệ quản lý trang:
      </Typography>
      <Typography sx={{ fontSize: '1.05rem', fontWeight: 700 }}>Thầy Ma Văn Thuận</Typography>
      <Box component="a" href="tel:0395260242" sx={{ display: 'inline-block', mt: 0.5, fontSize: '1.35rem', fontWeight: 800, color: '#fff', letterSpacing: '0.5px' }}>
        📞 0395 260 242
      </Box>
    </Box>
  );
}

/** Khung trắng như thẻ trên trang chủ GVĐM, vạch gradient ở mép trên. */
function TheTrang({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'rgba(255,255,255,0.98)',
        borderRadius: '16px',
        border: '3px solid rgba(255,255,255,0.5)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
        p: { xs: 2, md: 2.5 },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 4,
          background: `linear-gradient(90deg, ${MAU.chinh}, ${MAU.dam}, #f093fb)`,
        },
      }}
    >
      {children}
    </Box>
  );
}

/** Trang chưa đăng nhập: nền tím như trang chủ GVĐM, tiêu đề trắng, thẻ trắng. */
function TrangNen({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', background: NEN_TRANG_CHU, pt: `${CAO_DAU}px`, display: 'flex', flexDirection: 'column' }}>
      <DauTrang>
        <NutHocSinhVaoThi
          sx={{
            minHeight: { xs: 40, sm: 48 },
            px: { xs: 1.5, sm: 3 },
            fontSize: { xs: '0.95rem', sm: '1.15rem' },
            '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } },
          }}
        />
      </DauTrang>
      <Box component="main" sx={{ flex: 1, width: '100%', maxWidth: 1200, mx: 'auto', px: 2.5, py: { xs: 3, md: 5 } }}>
        {children}
      </Box>
      <Box component="footer" sx={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', borderTop: '1px solid rgba(255,255,255,0.2)', py: 3, px: 2, fontSize: '0.9rem', fontWeight: 500 }}>
        Phòng Thi Đổi Mới · ứng dụng đi cùng{' '}
        <Box component="a" href="https://giaoviendoimoi.com" target="_blank" rel="noopener noreferrer" sx={{ color: '#fff', fontWeight: 700 }}>
          Giáo viên Đổi mới
        </Box>
      </Box>
    </Box>
  );
}

/** Bốn bước dùng app, cũng là bốn mục của trang giáo viên: [biểu tượng, tên, mô tả]. */
const BUOC = [
  ['🏫', 'Tạo lớp', 'Dán danh sách từ Excel (Mã HS, Họ tên). App sinh mã cá nhân 4 số để in phát cho học sinh.'],
  ['📋', 'Chuẩn bị đề', 'Trắc nghiệm, đúng/sai, trả lời ngắn. Xem trước đúng như học sinh sẽ thấy.'],
  ['🖥️', 'Bắt đầu và theo dõi', 'Bấm Bắt đầu, đọc mã phòng. Sơ đồ phòng máy cho biết em nào đang làm, đã nộp, mất kết nối.'],
  ['📊', 'Có điểm ngay', 'Bài được chấm khi nộp, điểm thang 10. Câu trả lời ngắn viết khác đáp án thì giáo viên duyệt.'],
] as const;

/** Các bước dạng dòng thời gian, chữ trắng thẳng trên nền tím (không đóng khung, để khung đăng nhập nổi bật). */
function CacBuoc() {
  return (
    <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {BUOC.map(([ic, ten, moTa], i) => (
        <Box
          component="li"
          key={ten}
          sx={{
            position: 'relative',
            display: 'flex',
            gap: 2,
            pb: i < BUOC.length - 1 ? 3 : 0,
            // Đường nối từ vòng số này xuống vòng số sau.
            '&:not(:last-of-type)::before': { content: '""', position: 'absolute', left: 19, top: 44, bottom: 4, width: 2, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.4)' },
          }}
        >
          <Box aria-hidden sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: '50%', bgcolor: '#fff', color: MAU.dam, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: '1.1rem', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
            {i + 1}
          </Box>
          <Box sx={{ pt: 0.75 }}>
            <Typography component="h3" sx={{ color: '#fff', fontWeight: 800, fontSize: '1.15rem', lineHeight: 1.3, textShadow: '0 2px 10px rgba(0,0,0,0.15)' }}>
              <span aria-hidden>{ic}</span> {ten}
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.92)', fontSize: '0.95rem', lineHeight: 1.55, mt: 0.5 }}>{moTa}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Cam kết hiện trước ô đồng ý. Sửa chữ ở đây thì tăng PHIEN_BAN_DIEU_KHOAN (core/constants/dieuKhoan.ts). */
const CAM_KET = [
  'Dữ liệu học sinh (mã học sinh, họ tên) chỉ dùng cho việc kiểm tra của lớp mình. Bạn hoặc nhà trường là bên quyết định dữ liệu: bạn cam kết có căn cứ hợp pháp để nhập (được nhà trường cho phép, học sinh và cha mẹ học sinh đã được thông báo) và xoá khi không còn cần.',
  'Dữ liệu được lưu trên máy chủ Google Cloud đặt tại Singapore.',
  'Dùng cho bài kiểm tra định kỳ: bạn cam kết nhà trường đã cho phép tổ chức trên máy tính (Thông tư 22/2021, sửa đổi bởi Thông tư 89/2026) và tự lưu bản xuất kết quả theo thời hạn lưu trữ hồ sơ.',
  'Đề và hình ảnh bạn tải lên: bạn có quyền sử dụng; không tải lên đề kiểm tra chung của Sở hoặc đề đang phải giữ bí mật. Nội dung bị khiếu nại hoặc vi phạm pháp luật, bản quyền có thể bị gỡ ngay, không báo trước.',
];

/** Các cam kết + ô "Tôi đồng ý" (không tích sẵn), dùng ở màn đăng nhập và màn đồng ý lại. */
function OCamKet({ dongY, setDongY }: { dongY: boolean; setDongY: (v: boolean) => void }) {
  return (
    <>
      <Box component="ul" sx={{ m: 0, p: '10px 14px 10px 30px', bgcolor: '#fff8e1', borderRadius: '6px', borderLeft: '3px solid #ffb300', fontSize: '0.85rem', color: '#555', textAlign: 'left', '& li + li': { mt: 0.75 } }}>
        {CAM_KET.map((c) => <li key={c}>{c}</li>)}
      </Box>
      <FormControlLabel
        sx={{ mt: 1.5, mb: 2, mx: 0, alignItems: 'flex-start', textAlign: 'left', '& .MuiCheckbox-root': { pt: 0.25 } }}
        control={<Checkbox checked={dongY} onChange={(e) => setDongY(e.target.checked)} />}
        label={
          <Typography sx={{ fontSize: '0.95rem' }}>
            Tôi đã đọc và đồng ý với{' '}
            <Link href={TRANG_DIEU_KHOAN} target="_blank" rel="noopener noreferrer">Điều khoản sử dụng</Link>,{' '}
            <Link href={TRANG_BAO_MAT} target="_blank" rel="noopener noreferrer">Chính sách bảo mật</Link>{' '}
            và các cam kết trên.
          </Typography>
        }
      />
    </>
  );
}

/** Chỉ cho vào trang khi giáo viên đã đồng ý điều khoản bản hiện hành (bản mới thì đồng ý lại). */
function ChoDongY({ gvId, children }: { gvId: string; children: ReactNode }) {
  const { daDongY, loi: loiTuDong, dongY: guiDongY } = useDongY(gvId);
  const [dongY, setDongY] = useState(false);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState('');
  if (daDongY) return children;
  if (daDongY === undefined)
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', background: NEN_TRANG_CHU }}>
        <CircularProgress sx={{ color: '#fff' }} />
      </Box>
    );
  const cauLoiHien = loi || (loiTuDong ? cauLoi(loiTuDong, LOI_GV) : '');
  return (
    <TrangNen>
      <Box sx={{ maxWidth: 560, mx: 'auto' }}>
        <TheTrang>
          <Box sx={{ p: { xs: 1, md: 2 } }}>
            <Typography component="h1" sx={{ fontSize: '1.5rem', fontWeight: 800, mb: 1 }}>Điều khoản sử dụng đã cập nhật</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>Đọc và đồng ý các cam kết dưới đây để tiếp tục dùng Phòng Thi Đổi Mới.</Typography>
            <OCamKet dongY={dongY} setDongY={setDongY} />
            <Button
              fullWidth
              size="large"
              variant="contained"
              disabled={!dongY || dangGui}
              startIcon={dangGui ? <CircularProgress size={22} color="inherit" /> : undefined}
              onClick={async () => {
                setDangGui(true);
                setLoi('');
                try {
                  await guiDongY();
                } catch (e) {
                  setLoi(cauLoi(e, LOI_GV));
                  setDangGui(false);
                }
              }}
            >
              Đồng ý và tiếp tục
            </Button>
            <Button fullWidth sx={{ mt: 1 }} onClick={() => dangXuat()}>Không đồng ý, đăng xuất</Button>
            {cauLoiHien && <Alert severity="error" sx={{ mt: 2 }}>{cauLoiHien}</Alert>}
          </Box>
        </TheTrang>
      </Box>
    </TrangNen>
  );
}

function DangNhap({ coGoiGvdm }: { coGoiGvdm?: boolean }) {
  const [dangVao, setDangVao] = useState(false);
  const [loi, setLoi] = useState('');
  const [dongY, setDongY] = useState(false);
  return (
    <TrangNen>
      <Box
        sx={{
          display: 'grid',
          columnGap: 7,
          rowGap: { xs: 3, md: 4 },
          gridTemplateColumns: { xs: 'minmax(0,1fr)', md: 'minmax(0,1fr) 460px' },
          gridTemplateAreas: { xs: '"tieu-de" "dang-nhap" "cac-buoc"', md: '"tieu-de dang-nhap" "cac-buoc dang-nhap"' },
        }}
      >
        <Box sx={{ gridArea: 'tieu-de', alignSelf: 'end', textAlign: { xs: 'center', md: 'left' } }}>
          <Typography component="h1" sx={{ color: '#fff', fontWeight: 900, fontSize: { xs: '1.9rem', md: '2.6rem' }, lineHeight: 1.2, textShadow: '0 4px 30px rgba(0,0,0,0.3)' }}>
            Kiểm tra định kì ngay trong phòng máy
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.95)', fontWeight: 600, fontSize: { xs: '1rem', md: '1.15rem' }, mt: 1.5, textShadow: '0 2px 15px rgba(0,0,0,0.2)' }}>
            Tạo lớp, chọn đề, bấm Bắt đầu: học sinh làm bài trên máy, nộp xong là có điểm.
          </Typography>
        </Box>
        <Box sx={{ gridArea: 'dang-nhap', alignSelf: 'center' }}>
          <TheTrang>
            <Box sx={{ p: { xs: 1, md: 2 }, textAlign: 'center' }}>
              <Box aria-hidden sx={{ width: 76, height: 76, mx: 'auto', mb: 2, borderRadius: '20px', background: NEN_DAU, display: 'grid', placeItems: 'center', fontSize: '2.4rem', boxShadow: '0 8px 20px rgba(102,126,234,0.4)' }}>
                <School sx={{ fontSize: 44, color: '#fff' }} />
              </Box>
              <Typography
                component="h2"
                sx={{ display: 'inline-block', fontSize: { xs: '1.8rem', md: '2.1rem' }, fontWeight: 900, lineHeight: 1.2, background: NEN_DAU, backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' }}
              >
                Đăng nhập
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 1, mb: 2.5, fontSize: '1.05rem' }}>
                Dành cho giáo viên. Dùng tài khoản Google, không cần đăng ký, không mật khẩu riêng.
              </Typography>
              <OCamKet dongY={dongY} setDongY={setDongY} />
              <Button
                fullWidth
                size="large"
                variant="contained"
                startIcon={dangVao ? <CircularProgress size={24} color="inherit" /> : <Google />}
                disabled={dangVao || !dongY}
                sx={{
                  minHeight: 60,
                  fontSize: '1.15rem',
                  fontWeight: 700,
                  borderRadius: '14px',
                  background: NEN_DAU,
                  boxShadow: '0 6px 18px rgba(102,126,234,0.4)',
                  '& .MuiButton-startIcon > *:nth-of-type(1)': { fontSize: 26 },
                  '&:hover': { boxShadow: '0 8px 22px rgba(102,126,234,0.5)' },
                }}
                onClick={async () => {
                  setDangVao(true);
                  setLoi('');
                  try {
                    ghiNhoDongYTruocDangNhap();
                    await dangNhapGoogle();
                  } catch (e) {
                    setLoi(cauLoi(e, LOI_GV));
                    setDangVao(false);
                  }
                }}
              >
                {dangVao ? 'Đang đăng nhập…' : 'Đăng nhập với Google'}
              </Button>
              {loi && <Alert severity="error" sx={{ mt: 2, textAlign: 'left' }}>{loi}</Alert>}
              {coGoiGvdm && (
                <Alert severity="info" sx={{ mt: 2, textAlign: 'left' }}>
                  Đã nhận dữ liệu từ Giáo viên Đổi mới. Đăng nhập để xem trước và lưu.
                </Alert>
              )}
              <Box sx={{ mt: 3.5, textAlign: 'left' }}>
                <GhiChuHocSinh />
              </Box>
            </Box>
          </TheTrang>
        </Box>
        <Box sx={{ gridArea: 'cac-buoc', alignSelf: 'start' }}>
          <CacBuoc />
        </Box>
      </Box>
    </TrangNen>
  );
}

function ChuaCauHinh() {
  return (
    <TrangNen>
      <Box sx={{ maxWidth: 480, mx: 'auto' }}>
        <TheTrang>
          <Typography variant="h1" gutterBottom>Chưa nối máy chủ</Typography>
          <Typography>
            Tạo tệp <code>.env.local</code> theo <code>.env.example</code> (cấu hình web của project Firebase Thi trên máy), rồi chạy lại.
          </Typography>
        </TheTrang>
      </Box>
    </TrangNen>
  );
}
