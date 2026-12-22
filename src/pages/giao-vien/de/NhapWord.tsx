// Tạo đề từ file Word: chọn file .docx → em tách câu và đáp án → mở trang soạn đã điền sẵn để rà lại rồi mới lưu.
import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Download from '@mui/icons-material/Download';
import UploadFile from '@mui/icons-material/UploadFile';
import { TIEU_DE_TRONG, luuAnhTam } from '../../../features/kho-de';
import { docFileWord, ganAnh, taiFileMau } from '../../../features/nhap-word';
import { NEN_DAU } from '../chuDe';
import { SoanDe, type Nhap } from './SoanDe';

export function NhapWord({ gvId, truong = '', onDaLuu }: { gvId: string; truong?: string; onDaLuu?(): Promise<unknown> }) {
  const [dang, setDang] = useState('');
  const [loi, setLoi] = useState('');
  const [kq, setKq] = useState<{ khoi: Nhap & { canhBao: string[] }; lan: number }>();

  const chon = async (f?: File) => {
    if (!f) return;
    setDang('Đang đọc file…');
    setLoi('');
    try {
      const r = await docFileWord(f);
      if (!r.soCau) setLoi(r.canhBao[0] ?? 'Không đọc được câu nào.');
      else {
        // Hình trong đề: cất trên máy này (chưa lên máy chủ), bấm Lưu đề mới tải lên. Hình lỗi thì bỏ, có dòng nhắc.
        const diaChi = new Map<string, string>();
        let hong = 0;
        for (const [i, a] of r.anh.entries()) {
          setDang(`Đang đọc hình ${i + 1}/${r.anh.length}…`);
          try {
            diaChi.set(a.ma, (await luuAnhTam(new Blob([a.du as Uint8Array<ArrayBuffer>], { type: a.loai }))).src);
          } catch {
            hong++;
          }
        }
        const nd = r.anh.length ? ganAnh(r.noiDung, diaChi) : r.noiDung;
        const canhBao = hong ? [`${hong} hình không đọc được, em đã bỏ ra khỏi đề.`, ...r.canhBao] : r.canhBao;
        const t = { ...TIEU_DE_TRONG, ...nd.tieuDe };
        setKq({ khoi: { ten: r.ten, tieuDe: { ...t, truong: t.truong || truong }, nhom: nd.nhom, canhBao }, lan: (kq?.lan ?? 0) + 1 });
      }
    } catch (e) {
      setLoi(e instanceof Error ? e.message : 'Không đọc được file.');
    }
    setDang('');
  };

  if (kq) return <SoanDe key={kq.lan} gvId={gvId} khoiDau={kq.khoi} onDaLuu={onDaLuu} />;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Button href="#de" startIcon={<ArrowBack />} sx={{ mb: 1 }}>Danh sách đề</Button>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1.5 }}>Tạo đề từ file Word</Typography>
      <Box component="ol" sx={{ m: 0, mb: 2, pl: 3, '& li': { mb: 0.5 } }}>
        <li>Chưa biết viết đề thế nào thì <b>tải file mẫu</b> về xem, rồi sửa thành đề của mình.</li>
        <li>Bấm <b>Chọn file Word</b> và chọn file đề (có cả đáp án).</li>
        <li>Xem lại từng câu, sửa chỗ sai rồi bấm <b>Lưu</b>.</li>
      </Box>
      {loi && <Alert severity="error" sx={{ mb: 2 }}>{loi}</Alert>}
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center', mb: 1 }}>
        <Button component="label" variant="contained" size="large" disabled={!!dang} startIcon={dang ? <CircularProgress size={18} color="inherit" /> : <UploadFile />} sx={{ background: NEN_DAU }}>
          {dang || 'Chọn file Word (.docx)'}
          <input hidden type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { void chon(e.target.files?.[0]); e.target.value = ''; }} />
        </Button>
        <Button variant="outlined" size="large" startIcon={<Download />} onClick={taiFileMau}>Tải file mẫu</Button>
      </Box>
      <Typography sx={{ mb: 3, fontSize: '.9rem', color: 'text.secondary' }}>File được đọc ngay trên máy này. Hình trong đề chỉ được tải lên máy chủ khi bấm Lưu đề.</Typography>
      <Typography sx={{ fontWeight: 700, mb: 0.5 }}>Cách viết đề để đọc đúng</Typography>
      <Box component="ul" sx={{ m: 0, pl: 3, fontSize: '.95rem', '& li': { mb: 0.5 } }}>
        <li>Mỗi câu bắt đầu bằng <b>Câu 1.</b>, <b>Câu 2.</b>, …</li>
        <li>Trắc nghiệm: phương án <b>A. B. C. D.</b></li>
        <li>Đúng/Sai: bốn ý <b>a) b) c) d)</b></li>
        <li>Trả lời ngắn: chỉ có câu hỏi, không có phương án.</li>
        <li>Đáp án: ghi ở cuối đề, dưới dòng <b>ĐÁP ÁN</b>. Hoặc gạch chân / tô màu ngay phương án đúng.</li>
        <li>Công thức Equation và hình chèn bằng <b>Insert → Pictures</b> (PNG, JPG) đọc được. Hình vẽ bằng Shapes và công thức MathType chưa đọc được (MathType: chuyển sang Equation; hình vẽ: chụp lại thành ảnh rồi chèn).</li>
      </Box>
    </Box>
  );
}
