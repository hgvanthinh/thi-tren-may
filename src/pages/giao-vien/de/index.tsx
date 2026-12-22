// Trang Đề kiểm tra: đề của mình dạng bảng (tên, số câu, điểm, ngày tạo; không cuộn ngang), mỗi dòng có
// Xem · Sửa (đổi tên) · Nhân bản · Xoá; tạo đề mẫu (dữ liệu giả).
// Bấm "Xem" mở #de/<mã đề>: cả đề hiện trên trang như một văn bản (phương án, ý, đáp án) để giáo viên đọc lại.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import ScienceOutlined from '@mui/icons-material/ScienceOutlined';
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined';
import Visibility from '@mui/icons-material/VisibilityOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { TIEU_DE_TRONG, dsDe, nhanBanDe, soLaMa, taoDeMau, tongDiem, xoaDe, type CauGoc, type DeCuaToi } from '../../../features/kho-de';
import { dangCauNhap } from '../../../question-types/registry.import';
import { DauTrang, HopXacNhan, Khoi, LOI_GV, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { NEN_DAU } from '../chuDe';
import { KHE_COT } from '../../../question-types/_contract/trinhBay';
import { DongDeBai, TO_GIAY, TieuDe, diemPhan, soDiem as so, tenPhanMacDinh } from '../Giay';
import { NhapWord } from './NhapWord';
import { NutLayTuGvdm } from '../nhan-gvdm';
import { SoanDe } from './SoanDe';
import { ChuCongThuc } from '../../../core/utils/ChuCongThuc';

const DANG = Object.fromEntries(dangCauNhap.map((d) => [d.id, d]));
type Viec = { loai: 'nhan_ban' | 'xoa'; de: DeCuaToi };
/** Đỏ như bút chữa bài, để đáp án tách khỏi chữ đề. */
const MAU_DAP_AN = '#d32f2f';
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

export function TrangDe({ gvId, deId, che }: { gvId: string; deId?: string; che?: string }) {
  const [ds, setDs] = useState<DeCuaToi[]>();
  const [loi, setLoi] = useState('');
  const [dangTao, setDangTao] = useState(false);
  const [viec, setViec] = useState<Viec>();
  const [dangLam, setDangLam] = useState(false);

  const tai = useCallback(() => dsDe(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  const truong = ds?.find((d) => d.nguon !== 'mau' && d.noiDung.tieuDe?.truong)?.noiDung.tieuDe?.truong;
  // Chờ danh sách đề để điền sẵn tên trường; tải lỗi thì vẫn soạn được.
  if (deId === 'moi') return <TrangThaiTai dangTai={!ds && !loi} loi=""><SoanDe gvId={gvId} truong={truong} onDaLuu={tai} /></TrangThaiTai>;
  if (deId === 'word') return <NhapWord gvId={gvId} truong={truong} onDaLuu={tai} />;
  if (deId) {
    const de = ds?.find((d) => d.id === deId);
    return (
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        {che === 'sua' && de ? <SoanDe key={de.id} gvId={gvId} de={de} onDaLuu={tai} /> : <XemDe de={de} />}
      </TrangThaiTai>
    );
  }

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
  // Cùng thứ tự với dòng mô tả: Word (cách chính, nút đậm) → soạn trong app → lấy từ GVĐM; đề mẫu chỉ để thử nên nhạt nhất.
  const nutTao = (
    <>
      <Button variant="contained" href="#de/word" startIcon={<UploadFileOutlined />} sx={{ background: NEN_DAU }}>
        Tạo đề từ file Word
      </Button>
      <Button variant="outlined" href="#de/moi" startIcon={<EditNoteOutlined />}>Soạn đề mới</Button>
      <NutLayTuGvdm />
      <Button color="inherit" onClick={taoMau} disabled={dangTao} startIcon={<ScienceOutlined />} sx={{ color: 'text.secondary' }}>
        {dangTao ? 'Đang tạo…' : 'Tạo đề mẫu'}
      </Button>
    </>
  );

  return (
    <>
      {/* Chưa có đề thì bộ nút nằm ở khung trống bên dưới, không lặp lại ở đầu trang. */}
      <DauTrang
        tieuDe="Đề kiểm tra"
        phu="Tạo đề từ file Word, soạn ngay trong app, hoặc lấy từ giaoviendoimoi.com sang"
        nut={(!!ds?.length || !!loi) && nutTao}
      />
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        {ds?.length === 0 ? (
          <TrongRong bieuTuong="📋" tieuDe="Chưa có đề nào" moTa='Bấm "Tạo đề từ file Word" để đưa đề có sẵn vào, "Soạn đề mới" để soạn từ đầu, hoặc "Tạo đề mẫu" để có một đề thử.' nut={nutTao} />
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
                          <NutDong chu="Sửa" icon={<EditOutlined />} href={`#de/${d.id}/sua`} />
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

/** Cả đề trên trang, trình bày như văn bản Word: chữ đen, phương án xuống dòng; đáp án đỏ cuối dòng (mặc định) hoặc gom ở cuối đề. */
function XemDe({ de }: { de?: DeCuaToi }) {
  const [hienDapAn, setHienDapAn] = useState(true);
  const quayLai = (
    <Stack direction="row" sx={{ mb: 2, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
      <Button href="#de" startIcon={<ArrowBack />}>Danh sách đề</Button>
      {de && (
        <Typography variant="body2" color="text.secondary">
          {de.noiDung.nhom.reduce((t, n) => t + n.cau.length, 0)} câu · {so(tongDiem(de.noiDung))} điểm
        </Typography>
      )}
      {de && <Button href={`#de/${de.id}/sua`} startIcon={<EditOutlined />}>Sửa đề</Button>}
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
  const tieuDe = { ...TIEU_DE_TRONG, ...de.noiDung.tieuDe };
  return (
    <>
      {quayLai}
      <Box component="article" sx={TO_GIAY}>
        {/* Đề chưa điền tiêu đề (đề cũ, đề nhận từ GVĐM): lấy tên đề làm tiêu đề. */}
        {Object.values(tieuDe).some(Boolean) ? (
          <TieuDe tieuDe={tieuDe} />
        ) : (
          <Box component="h1" sx={{ m: 0, textAlign: 'center', fontSize: '1.4rem', fontWeight: 700 }}>{de.ten}</Box>
        )}
        <DongDeBai />

        {de.noiDung.nhom.map((n, i) => (
          <Box key={i} sx={{ mt: i ? 2 : 1 }}>
            <p><b>{soLaMa(i + 1)}. {n.ten || tenPhanMacDinh(n)} {diemPhan(n)}</b></p>
            {n.ngu_lieu?.loai === 'audio' && <Box component="p" sx={{ fontStyle: 'italic' }}>(Bài nghe: {n.ngu_lieu.url})</Box>}
            {n.ngu_lieu?.text && (
              <Box component="p" sx={{ whiteSpace: 'pre-wrap', textAlign: 'justify', textIndent: '2em', mb: 1 }}><ChuCongThuc chu={n.ngu_lieu.text} /></Box>
            )}
            {n.cau.map((c) => {
              const vb = vanBan(c);
              return (
                <Box key={c.id} sx={{ mt: 0.5 }}>
                  <Box component="p" sx={{ textAlign: 'justify', whiteSpace: 'pre-wrap' }}>
                    {/* Các câu trong phần cùng điểm thì tổng điểm ở tên phần là đủ; khác nhau mới ghi từng câu. */}
                    <b>Câu {thuTu.get(c)}{n.cau.some((x) => x.diem !== c.diem) && ` (${so(c.diem)} điểm)`}:</b> <ChuCongThuc chu={c.de} />
                  </Box>
                  {vb ? (
                    <Box sx={{ display: 'grid', gridTemplateColumns: vb.cot ?? 'minmax(0, 1fr)', columnGap: `${KHE_COT}px` }}>
                      {vb.dong.map((d, k) => (
                        <p key={k}>
                          <ChuCongThuc chu={d.chu} />
                          {hienDapAn && d.dapAn && <Box component="span" sx={{ color: MAU_DAP_AN }}> ({d.dapAn})</Box>}
                        </p>
                      ))}
                      {vb.ghiChu && (
                        <Box component="p" sx={{ my: 0.5, px: 1.5, py: 0.5, borderLeft: '5px solid #ed6c02', bgcolor: '#fff4e5', fontWeight: 700, color: '#b45309' }}>
                          ✎ {vb.ghiChu}
                        </Box>
                      )}
                    </Box>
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
