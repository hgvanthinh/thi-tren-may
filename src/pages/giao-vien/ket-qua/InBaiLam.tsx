// Xuất bài làm của cả ca để nhà trường lưu minh chứng: mỗi em một bài như bài thi giấy (đúng mã đề em đã thấy,
// phương án em chọn khoanh đỏ, điểm từng câu), mỗi em sang trang mới. Giáo viên bấm In rồi chọn "Lưu dưới dạng PDF".
// Không thêm thư viện tạo PDF: trình duyệt in giữ chữ, công thức, hình sắc nét.
import { Fragment, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import GlobalStyles from '@mui/material/GlobalStyles';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import type { DeHocSinh } from '../../../core/types/deThi';
import { ChuCongThuc } from '../../../core/utils/ChuCongThuc';
import { cauLoi } from '../../../core/utils/loi';
import { quyThang10 } from '../../../core/utils/diem';
import { layDeDongBang, type BaiLam, type CaThi } from '../../../features/ca-thi';
import { layTieuDe, type TieuDeDe } from '../../../features/kho-de';
import { baiIn } from '../../../features/lam-bai';
import type { DongTomTat } from '../../../features/theo-doi';
import { layDangCauClient } from '../../../question-types/registry.client';
import { MAU_DO } from '../../../question-types/_contract/inBai';
import { TieuDe, soDiem as so } from '../Giay';
import { LOI_GV } from '../chung';

const p2 = (n: number) => String(n).padStart(2, '0');
const ngay = (ms: number) => {
  const d = new Date(ms);
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const gio = (ms: number) => {
  const d = new Date(ms);
  return `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
};

/** Khi in: hộp thoại thành trang thường để in đủ mọi trang (IN_HOP_THOAI ở GiaoVienApp đã ẩn #app và hàng nút). */
const KIEU_IN = (
  <GlobalStyles
    styles={{
      '@page': { size: 'A4', margin: '12mm 14mm' },
      '@media print': {
        '.in-bai-lam.MuiDialog-root': { position: 'static' },
        '.in-bai-lam .MuiDialog-paper': { height: 'auto', overflow: 'visible', display: 'block' },
        '.in-bai-lam .MuiDialogContent-root': { padding: 0, background: 'none' },
        '.in-bai-lam .chi-man-hinh': { display: 'none' },
      },
    }}
  />
);

const TO = {
  width: '100%',
  maxWidth: '210mm',
  mx: 'auto',
  mb: 3,
  p: '12mm 14mm',
  bgcolor: '#fff',
  color: '#000',
  boxShadow: '0 2px 10px rgba(0,0,0,.15)',
  fontFamily: "'Times New Roman', Times, serif",
  fontSize: '13pt',
  lineHeight: 1.4,
  printColorAdjust: 'exact',
  WebkitPrintColorAdjust: 'exact',
  '& p': { m: 0 },
  '&:not(:last-of-type)': { breakAfter: 'page' },
  '@media print': { maxWidth: 'none', m: 0, p: 0, boxShadow: 'none' },
} as const;

const O = { border: '1px solid #000', p: '4px 8px' } as const;

function ToBai({ ca, d, bai, de, tieuDe, inLuc }: { ca: CaThi; d: DongTomTat; bai: BaiLam; de: DeHocSinh; tieuDe?: TieuDeDe; inLuc: number }) {
  const { may, ngoaiMay } = baiIn(de, bai);
  const coNgoaiMay = (ca.diemNgoaiMay ?? 0) > 0;
  const coDiem = bai.diem !== null && bai.diemToiDa !== null;
  const nop =
    bai.trangThai === 'da_nop'
      ? bai.nopLuc
        ? `${gio(bai.nopLuc)}${bai.chotBoiGv ? ' (giáo viên thu bài khi kết thúc ca)' : ''}`
        : 'Đã nộp'
      : `Chưa nộp (in theo lần lưu cuối${bai.lanCuoi ? ` lúc ${gio(bai.lanCuoi)}` : ''})`;
  return (
    <Box className="to-bai" sx={TO}>
      {tieuDe ? (
        <TieuDe tieuDe={{ ...tieuDe, maDe: '' }} />
      ) : (
        <Box sx={{ textAlign: 'center', fontWeight: 700, textTransform: 'uppercase' }}>{ca.tenDe || ca.ten}</Box>
      )}
      <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: '1fr 150px', gap: 1, alignItems: 'stretch' }}>
        <Box sx={{ ...O, display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2 }}>
          <div style={{ gridColumn: '1 / -1' }}>Họ và tên: <b>{d.hoTen}</b></div>
          <div>Số báo danh: <b>{d.maHs || '—'}</b></div>
          <div>Lớp: <b>{ca.tenLop ?? ''}</b></div>
          <div style={{ gridColumn: '1 / -1' }}>Ca thi: {ca.ten}</div>
          <div>Ngày thi: {ngay(ca.batDau)}</div>
          <div>Thời gian: {ca.thoiLuongPhut} phút</div>
          <div>Vào lúc: {bai.vaoLuc ? gio(bai.vaoLuc) : '—'}</div>
          <div>Nộp lúc: {nop}</div>
          <div>Rời màn hình: {bai.roiManHinh} lần</div>
          <div>Nhập sai mã: {bai.saiMa} lần</div>
          {bai.bienNhan && <div style={{ gridColumn: '1 / -1' }}>Mã biên nhận: <b>{bai.bienNhan}</b></div>}
        </Box>
        <Box sx={{ ...O, textAlign: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <b>ĐIỂM</b>
          {coDiem ? (
            <>
              <Box sx={{ color: MAU_DO, fontSize: '22pt', fontWeight: 700, lineHeight: 1.2 }}>
                {coNgoaiMay ? so(Number(bai.diem)) : so(quyThang10(Number(bai.diem), Number(bai.diemToiDa)))}
              </Box>
              <small>{coNgoaiMay ? `phần trên máy, tối đa ${so(Number(bai.diemToiDa))}` : `${so(Number(bai.diem))}/${so(Number(bai.diemToiDa))} điểm thô`}</small>
            </>
          ) : (
            <small>Chưa chấm</small>
          )}
        </Box>
      </Box>
      {coNgoaiMay && <Box sx={{ mt: 1 }}>Tự luận/thực hành (tối đa {so(ca.diemNgoaiMay ?? 0)} điểm, giáo viên ghi): ............</Box>}
      <Box sx={{ mt: 2, mb: 1, textAlign: 'center', fontWeight: 700 }}>ĐỀ BÀI VÀ BÀI LÀM CỦA HỌC SINH</Box>
      {may.map((c, i) => {
        const dang = layDangCauClient(c.cau.type);
        const nguLieu = c.nguLieu && (i === 0 || may[i - 1].nhom !== c.nhom) ? c.nguLieu : null;
        return (
          <Fragment key={c.cau.id}>
            {nguLieu && (
              <Box sx={{ my: 1, p: 1, border: '1px solid #9e9e9e', whiteSpace: 'pre-wrap' }}>
                {nguLieu.loai === 'passage' ? <ChuCongThuc chu={nguLieu.text} /> : <i>(Phần nghe: học sinh nghe bài trên máy)</i>}
              </Box>
            )}
            <Box sx={{ mt: 1, breakInside: 'avoid' }}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
                <Box sx={{ flex: 1, whiteSpace: 'pre-wrap' }}>
                  <b>Câu {c.stt}</b> <i>({so(c.cau.diem)} điểm)</i>: <ChuCongThuc chu={(c.cau.pub as { de?: string }).de ?? ''} />
                </Box>
                {c.cham && (
                  <Box sx={{ color: MAU_DO, fontStyle: 'italic', whiteSpace: 'nowrap' }}>
                    {c.cham.tiLe >= 1 ? '✓' : c.cham.tiLe > 0 ? '±' : '✗'} {so(c.cham.diem)}/{so(c.cau.diem)}
                  </Box>
                )}
              </Box>
              <Box sx={{ pl: 2 }}>{dang ? <dang.InBai pub={c.pub} ans={c.ans} /> : <i>(Dạng câu chưa hỗ trợ in)</i>}</Box>
            </Box>
          </Fragment>
        );
      })}
      {ngoaiMay.map(({ stt, cau }) => {
        const dang = layDangCauClient(cau.type);
        return (
          <Box key={cau.id} sx={{ mt: 1, breakInside: 'avoid' }}>
            <Box sx={{ whiteSpace: 'pre-wrap' }}>
              <b>Câu {stt}</b> <i>({so(cau.diem)} điểm)</i>: <ChuCongThuc chu={(cau.pub as { de?: string }).de ?? ''} />
            </Box>
            <Box sx={{ pl: 2 }}>{dang && <dang.InBai pub={cau.pub} ans={undefined} />}</Box>
          </Box>
        );
      })}
      <Box sx={{ mt: 2, pt: 1, borderTop: '1px solid #9e9e9e', fontSize: '10pt', fontStyle: 'italic' }}>
        Phương án khoanh đỏ là phương án học sinh đã chọn; điểm từng câu do máy chấm. Thứ tự câu và phương án đúng như học sinh thấy khi làm bài.
        Bài in từ Thi trên máy ngày {ngay(inLuc)}.
      </Box>
    </Box>
  );
}

/** `ds`: bảng tóm tắt của trang Kết quả (đã xếp theo số báo danh). Chỉ in em đã vào thi. */
export function InBaiLam({ gvId, ca, ds, bai, onDong }: { gvId: string; ca: CaThi; ds: DongTomTat[]; bai: BaiLam[]; onDong(): void }) {
  const [de, setDe] = useState<DeHocSinh | null>();
  const [tieuDe, setTieuDe] = useState<TieuDeDe>();
  const [loi, setLoi] = useState('');
  const [inLuc] = useState(() => Date.now());

  useEffect(() => {
    layDeDongBang(ca.snapId).then((d) => setDe(d?.banHs ?? null), (e) => setLoi(cauLoi(e, LOI_GV)));
    // Tiêu đề (tên trường, kì kiểm tra) lấy từ đề gốc; đề đã xoá thì in tên đề thay.
    layTieuDe(gvId, ca.deId).then(setTieuDe, () => undefined);
  }, [gvId, ca.snapId, ca.deId]);

  const theoHs = new Map(bai.map((b) => [b.hsId, b]));
  const dsIn = ds.flatMap((d) => {
    const b = theoHs.get(d.hocSinhId);
    return b && b.vaoLuc !== null ? [{ d, b }] : [];
  });
  const khongThi = ds.length - dsIn.length;

  const inRa = () => {
    // Tên tệp PDF trình duyệt gợi ý lấy theo tiêu đề trang.
    const cu = document.title;
    document.title = `Bài làm ${ca.ten} ${ngay(ca.batDau).replace(/\//g, '-')}`;
    window.print();
    document.title = cu;
  };

  return (
    <Dialog open fullScreen onClose={onDong} className="in-bai-lam">
      {KIEU_IN}
      <DialogActions sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, px: 3 }}>
        <Typography>
          <b>Bài làm {ca.ten}</b> · {dsIn.length} bài{khongThi > 0 && ` · ${khongThi} em không thi (không có bài)`}
          <br />
          <small>Bấm "In / Lưu PDF", chọn máy in <b>Lưu dưới dạng PDF</b> (Save as PDF) để có một tệp PDF cả ca cho nhà trường lưu.</small>
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button onClick={onDong}>Đóng</Button>
          <Button variant="contained" onClick={inRa} disabled={!de || !dsIn.length}>In / Lưu PDF</Button>
        </Box>
      </DialogActions>
      <DialogContent sx={{ bgcolor: '#eceff1', pt: 2 }}>
        {loi && <Alert severity="error" className="chi-man-hinh">{loi}</Alert>}
        {de === undefined && !loi && <LinearProgress className="chi-man-hinh" />}
        {de === null && <Alert severity="warning" className="chi-man-hinh">Không tìm thấy bản đề của ca này.</Alert>}
        {de && !dsIn.length && <Alert severity="info" className="chi-man-hinh">Chưa có học sinh nào vào thi.</Alert>}
        {de && dsIn.map(({ d, b }) => <ToBai key={b.id} ca={ca} d={d} bai={b} de={de} tieuDe={tieuDe} inLuc={inLuc} />)}
      </DialogContent>
    </Dialog>
  );
}
