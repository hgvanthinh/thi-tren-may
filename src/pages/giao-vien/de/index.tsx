// Trang Đề kiểm tra: đề của mình dạng bảng (tên, số câu, điểm, ngày tạo; không cuộn ngang), mỗi dòng có
// Xem · Sửa (đổi tên) · Nhân bản · Xoá; tạo đề mẫu (dữ liệu giả).
// Bấm "Xem" mở #de/<mã đề>: cả đề hiện trên trang như một văn bản (phương án, ý, đáp án) để giáo viên đọc lại.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import Visibility from '@mui/icons-material/VisibilityOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { doiTenDe, dsDe, nhanBanDe, taoDeMau, xoaDe, TEN_DE_TOI_DA, type CauGoc, type DeCuaToi } from '../../../features/kho-de';
import { dangCauNhap } from '../../../question-types/registry.import';
import { DauTrang, HopXacNhan, Khoi, LOI_GV, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU } from '../chuDe';

const DANG = Object.fromEntries(dangCauNhap.map((d) => [d.id, d]));
type Viec = { loai: 'sua' | 'nhan_ban' | 'xoa'; de: DeCuaToi };
/** Đỏ như bút chữa bài, để đáp án tách khỏi chữ đề. */
const MAU_DAP_AN = '#d32f2f';
const so = (x: number) => String(x).replace('.', ',');
const vanBan = (c: CauGoc) => DANG[c.type]?.vanBan(c);

/** Tên đề dài: xuống dòng, tối đa 2 dòng rồi "…" (bảng không phải cuộn ngang). */
const HAI_DONG = {
  fontWeight: 600,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
  overflowWrap: 'anywhere',
} as const;

/** Nút thao tác trên dòng: màn rộng có chữ, màn hẹp chỉ còn biểu tượng (rê chuột hiện tên). */
function NutDong(p: { chu: string; icon: ReactNode; href?: string; nguyHiem?: boolean; onClick?(): void }) {
  return (
    <Button
      size="small"
      color={p.nguyHiem ? 'error' : 'primary'}
      href={p.href}
      onClick={p.onClick}
      title={p.chu}
      aria-label={p.chu}
      startIcon={p.icon}
      sx={{ minWidth: 0, '& .MuiButton-startIcon': { mr: { xs: 0, lg: 1 }, ml: { xs: 0, lg: -0.5 } } }}
    >
      <Box component="span" sx={{ display: { xs: 'none', lg: 'inline' } }}>{p.chu}</Box>
    </Button>
  );
}

export function TrangDe({ gvId, deId }: { gvId: string; deId?: string }) {
  const [ds, setDs] = useState<DeCuaToi[]>();
  const [loi, setLoi] = useState('');
  const [dangTao, setDangTao] = useState(false);
  const [viec, setViec] = useState<Viec>();
  const [dangLam, setDangLam] = useState(false);

  const tai = useCallback(() => dsDe(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  if (deId)
    return (
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        <XemDe de={ds?.find((d) => d.id === deId)} />
      </TrangThaiTai>
    );

  const taoMau = async () => {
    setDangTao(true);
    try {
      await taoDeMau(gvId);
      baoNhanh('Đã tạo đề mẫu');
      await tai();
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangTao(false);
  };
  const nutTao = (
    <Button variant="contained" onClick={taoMau} disabled={dangTao} sx={{ background: NEN_DAU }}>
      {dangTao ? 'Đang tạo…' : 'Tạo đề mẫu'}
    </Button>
  );

  return (
    <>
      <DauTrang tieuDe="Đề kiểm tra" phu="Kéo đề từ Giáo viên Đổi mới sẽ có ở bản sau. Bản này dùng đề mẫu (dữ liệu giả)." nut={nutTao} />
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        {ds?.length === 0 ? (
          <TrongRong bieuTuong="📋" tieuDe="Chưa có đề nào" moTa='Bấm "Tạo đề mẫu" để có một đề thử.' nut={nutTao} />
        ) : (
          <Khoi>
            <TableContainer>
              <Table size="small" sx={{ '& td, & th': { whiteSpace: 'nowrap' }, '& td.ten-de': { whiteSpace: 'normal', width: '100%' } }}>
                <TableHead>
                  <TableRow>
                    <TableCell align="right">STT</TableCell>
                    <TableCell>Tên đề</TableCell>
                    <TableCell align="right">Số câu</TableCell>
                    <TableCell align="right">Tổng điểm</TableCell>
                    <TableCell>Ngày tạo</TableCell>
                    <TableCell align="right">Thao tác</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {ds?.map((d, i) => {
                    const cau = d.noiDung.nhom.flatMap((n) => n.cau);
                    return (
                      <TableRow key={d.id} hover>
                        <TableCell align="right">{i + 1}</TableCell>
                        <TableCell className="ten-de" title={d.ten}>
                          <Link href={`#de/${d.id}`} underline="hover" sx={HAI_DONG}>{d.ten}</Link>
                        </TableCell>
                        <TableCell align="right">{cau.length}</TableCell>
                        <TableCell align="right">{so(cau.reduce((t, c) => t + c.diem, 0))}</TableCell>
                        <TableCell>{new Date(d.taoLuc).toLocaleDateString('vi-VN')}</TableCell>
                        <TableCell align="right">
                          <NutDong chu="Xem" icon={<Visibility />} href={`#de/${d.id}`} />
                          <NutDong chu="Sửa" icon={<EditOutlined />} onClick={() => setViec({ loai: 'sua', de: d })} />
                          <NutDong chu="Nhân bản" icon={<ContentCopy />} onClick={() => setViec({ loai: 'nhan_ban', de: d })} />
                          <NutDong chu="Xoá" icon={<DeleteOutline />} nguyHiem onClick={() => setViec({ loai: 'xoa', de: d })} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Khoi>
        )}
      </TrangThaiTai>
      {viec?.loai === 'sua' && <HopDoiTen gvId={gvId} de={viec.de} onDong={() => setViec(undefined)} onXong={tai} />}
      {(viec?.loai === 'nhan_ban' || viec?.loai === 'xoa') && (
        <HopXacNhan
          tieuDe={viec.loai === 'xoa' ? `Xoá đề “${viec.de.ten}”?` : `Nhân bản đề “${viec.de.ten}”?`}
          nutDongY={viec.loai === 'xoa' ? 'Xoá đề' : 'Nhân bản'}
          nguyHiem={viec.loai === 'xoa'}
          dangLam={dangLam}
          onHuy={() => setViec(undefined)}
          onDongY={async () => {
            setDangLam(true);
            try {
              if (viec.loai === 'xoa') {
                await xoaDe(gvId, viec.de.id);
                baoNhanh('Đã xoá đề');
              } else {
                await nhanBanDe(gvId, viec.de, ds?.map((d) => d.ten) ?? []);
                baoNhanh('Đã nhân bản đề');
              }
              await tai();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
            }
            setDangLam(false);
            setViec(undefined);
          }}
        >
          <Typography>
            {viec.loai === 'xoa'
              ? 'Xoá hẳn đề này, không lấy lại được. Các ca đã thi bằng đề này vẫn giữ nguyên đề và điểm.'
              : 'Tạo một đề mới giống hệt đề này, tên thêm “(bản sao)”.'}
          </Typography>
        </HopXacNhan>
      )}
    </>
  );
}

/** Đổi tên đề (nút Sửa). Nội dung câu sửa ở Giáo viên Đổi mới rồi gửi lại. */
function HopDoiTen({ gvId, de, onDong, onXong }: { gvId: string; de: DeCuaToi; onDong(): void; onXong(): void }) {
  const [ten, setTen] = useState(de.ten);
  const [dangLuu, setDangLuu] = useState(false);
  const t = ten.trim();
  const hopLe = t.length >= 1 && t.length <= TEN_DE_TOI_DA;

  const luu = async () => {
    setDangLuu(true);
    try {
      await doiTenDe(gvId, de.id, t);
      baoNhanh('Đã đổi tên đề');
      onXong();
      onDong();
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
      setDangLuu(false);
    }
  };

  return (
    <Dialog open onClose={dangLuu ? undefined : onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Sửa tên đề</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          label="Tên đề"
          value={ten}
          onChange={(e) => setTen(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && hopLe && t !== de.ten && !dangLuu && luu()}
          error={!hopLe}
          helperText={!hopLe ? `Từ 1 đến ${TEN_DE_TOI_DA} ký tự` : 'Đổi tên không ảnh hưởng các ca đã thi bằng đề này.'}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong} disabled={dangLuu}>Huỷ</Button>
        <Button variant="contained" onClick={luu} disabled={!hopLe || t === de.ten || dangLuu} sx={{ background: NEN_DAU }}>
          {dangLuu ? 'Đang lưu…' : 'Lưu'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Cả đề trên trang, trình bày như văn bản Word: chữ đen, phương án xuống dòng; đáp án đỏ cuối dòng (mặc định) hoặc gom ở cuối đề. */
function XemDe({ de }: { de?: DeCuaToi }) {
  const [hienDapAn, setHienDapAn] = useState(true);
  const quayLai = (
    <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
      <Button href="#de" startIcon={<ArrowBack />}>Danh sách đề</Button>
      {de && (
        <FormControlLabel
          control={<Switch checked={hienDapAn} onChange={(e) => setHienDapAn(e.target.checked)} />}
          label="Hiện đáp án trong đề"
        />
      )}
    </Stack>
  );
  if (!de)
    return (
      <>
        {quayLai}
        <Alert severity="warning">Không tìm thấy đề này. Có thể đề đã bị xoá.</Alert>
      </>
    );

  const cau = de.noiDung.nhom.flatMap((n) => n.cau);
  const thuTu = new Map(cau.map((c, i) => [c, i + 1]));
  return (
    <>
      {quayLai}
      <Box
        component="article"
        sx={{
          maxWidth: 800,
          mx: 'auto',
          color: '#000',
          fontFamily: "'Times New Roman', Times, serif",
          fontSize: '1.15rem',
          lineHeight: 1.6,
          '& p': { m: 0 },
        }}
      >
        <Box component="h1" sx={{ m: 0, textAlign: 'center', fontSize: '1.4rem', fontWeight: 700 }}>{de.ten}</Box>
        <Box component="p" sx={{ textAlign: 'center', fontStyle: 'italic' }}>
          Gồm {cau.length} câu, tổng {so(cau.reduce((t, c) => t + c.diem, 0))} điểm
        </Box>

        {de.noiDung.nhom.map((n, i) => (
          <Box key={i} sx={{ mt: 2 }}>
            {n.ngu_lieu?.text && (
              <Box component="p" sx={{ whiteSpace: 'pre-wrap', textAlign: 'justify', textIndent: '2em', mb: 1 }}>{n.ngu_lieu.text}</Box>
            )}
            {n.cau.map((c) => {
              const vb = vanBan(c);
              return (
                <Box key={c.id} sx={{ mt: 1.5 }}>
                  <p>
                    <b>Câu {thuTu.get(c)}</b> ({so(c.diem)} điểm). {c.de}
                  </p>
                  {vb ? (
                    vb.dong.map((d, k) => (
                      <Box component="p" key={k} sx={{ pl: 4 }}>
                        {d.chu}
                        {hienDapAn && d.dapAn && <Box component="span" sx={{ color: MAU_DAP_AN }}> ({d.dapAn})</Box>}
                      </Box>
                    ))
                  ) : (
                    <Box component="p" sx={{ pl: 4, fontStyle: 'italic' }}>(Dạng câu chưa hỗ trợ: {c.type})</Box>
                  )}
                </Box>
              );
            })}
          </Box>
        ))}

        {/* Đáp án đã nằm trong đề thì không gom lại ở cuối; tắt đi thì đề sạch, đáp án gom ở cuối như đề giấy. */}
        {!hienDapAn && (
          <>
            <Box component="h2" sx={{ mt: 4, mb: 1, pt: 2, borderTop: '1px solid #000', textAlign: 'center', fontSize: '1.2rem', fontWeight: 700 }}>
              ĐÁP ÁN
            </Box>
            {cau.map((c) => (
              <p key={c.id}>
                <b>Câu {thuTu.get(c)}:</b> {vanBan(c)?.dapAn || '—'}
              </p>
            ))}
          </>
        )}
      </Box>
    </>
  );
}
