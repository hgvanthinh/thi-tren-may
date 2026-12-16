// Tạo đề từ file Word: chọn file .docx → em tách câu và đáp án → mở trang soạn đã điền sẵn để rà lại rồi mới lưu.
import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import UploadFile from '@mui/icons-material/UploadFile';
import { TIEU_DE_TRONG } from '../../../features/kho-de';
import { docFileWord } from '../../../features/nhap-word';
import { NEN_DAU } from '../chuDe';
import { SoanDe, type Nhap } from './SoanDe';

const MAU = `Câu 1. She ___ to school every day.
A. go   B. goes   C. going   D. gone
Câu 2. a) Cats can fly.  b) Dogs bark.  c) Fish swim.  d) Birds swim only.
Câu 3. Fill in: He ___ (be) a teacher.

ĐÁP ÁN
1. B   2. a-S, b-Đ, c-Đ, d-S   3. is`;

export function NhapWord({ gvId, truong = '' }: { gvId: string; truong?: string }) {
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState('');
  const [kq, setKq] = useState<{ khoi: Nhap & { canhBao: string[] }; lan: number }>();

  const chon = async (f?: File) => {
    if (!f) return;
    setDang(true);
    setLoi('');
    try {
      const r = await docFileWord(f);
      if (!r.soCau) setLoi(r.canhBao[0] ?? 'Không đọc được câu nào.');
      else {
        const t = { ...TIEU_DE_TRONG, ...r.noiDung.tieuDe };
        setKq({ khoi: { ten: r.ten, tieuDe: { ...t, truong: t.truong || truong }, nhom: r.noiDung.nhom, canhBao: r.canhBao }, lan: (kq?.lan ?? 0) + 1 });
      }
    } catch (e) {
      setLoi(e instanceof Error ? e.message : 'Không đọc được file.');
    }
    setDang(false);
  };

  if (kq) return <SoanDe key={kq.lan} gvId={gvId} khoiDau={kq.khoi} />;

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Button href="#de" startIcon={<ArrowBack />} sx={{ mb: 1 }}>Danh sách đề</Button>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Tạo đề từ file Word</Typography>
      <Typography sx={{ mb: 1 }}>
        Chọn file .docx có đề và đáp án. Em tách từng câu rồi mở trang soạn để thầy/cô xem lại, sửa chỗ sai và bấm Lưu. File của thầy/cô không bị gửi đi đâu, em đọc ngay trên máy này.
      </Typography>
      <Typography component="div" sx={{ mb: 1, fontSize: '.95rem' }}>
        Em hiểu cách viết như sau:
        <ul style={{ margin: '4px 0', paddingLeft: 22 }}>
          <li>Mỗi câu bắt đầu bằng "Câu 1." hoặc "1."; phương án "A." "B." "C." "D." (xuống dòng hoặc cùng một dòng đều được).</li>
          <li>Câu đúng/sai: bốn ý a), b), c), d). Câu trả lời ngắn: không có phương án.</li>
          <li>Đáp án: ghi ở cuối đề sau dòng "ĐÁP ÁN" (dòng chữ hoặc bảng), hoặc tô màu / gạch chân / in đậm / thêm dấu * ngay phương án đúng.</li>
          <li>Đoạn văn dài đứng trước một nhóm câu được lấy làm đoạn đọc của nhóm đó. Hình ảnh và công thức em chưa đọc được.</li>
        </ul>
      </Typography>
      <Box component="pre" sx={{ bgcolor: '#f5f7fa', border: '1px solid #cfd8dc', borderRadius: 1, p: 1.5, fontSize: '.85rem', whiteSpace: 'pre-wrap', mb: 2 }}>{MAU}</Box>
      {loi && <Alert severity="error" sx={{ mb: 2 }}>{loi}</Alert>}
      <Button component="label" variant="contained" size="large" disabled={dang} startIcon={dang ? <CircularProgress size={18} color="inherit" /> : <UploadFile />} sx={{ background: NEN_DAU }}>
        {dang ? 'Đang đọc file…' : 'Chọn file Word (.docx)'}
        <input hidden type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => { void chon(e.target.files?.[0]); e.target.value = ''; }} />
      </Button>
    </Box>
  );
}
