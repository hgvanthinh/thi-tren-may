// Nút "Lấy từ Giáo Viên Đổi Mới" ở trang Đề kiểm tra: mở trang Giáo viên Đổi mới ở tab riêng (moGvdm). Giáo viên tạo đề / chọn câu
// bên đó rồi bấm "Thi trên máy": gói gửi thẳng về tab này, hộp "Nhận đề" hiện ra (useGoiTuGvdm), không mở thêm tab.
import { useState } from 'react';
import Button from '@mui/material/Button';
import CloudDownloadOutlined from '@mui/icons-material/CloudDownloadOutlined';
import KeyboardArrowDown from '@mui/icons-material/KeyboardArrowDown';
import Divider from '@mui/material/Divider';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { moGvdm } from '../../../features/nhan-gvdm';
import { baoNhanh } from '../chung';
import { MAU } from '../chuDe';

/** Tên nút ghi đúng chữ trên nút bên giaoviendoimoi.com. */
const MUC: { ten: string; cach: string; duongDan: string }[] = [
  { ten: 'Đề thi tạo bằng AI', cach: 'Tạo đề (hoặc mở lại ở 🕘 Lịch sử), rồi bấm "🖥️ Thi trên máy" dưới đề', duongDan: '/ai-tools/tao-de-thi' },
  { ten: 'Kho câu hỏi', cach: 'Tích chọn các câu, rồi bấm "🖥️ Thi trên máy"', duongDan: '/question-bank' },
  { ten: 'Câu hỏi tạo bằng AI', cach: 'Tạo câu hỏi, rồi bấm "Gửi sang Thi trên máy"', duongDan: '/ai-tools/tao-cau-hoi' },
];

const CHU_PHU = { sx: { whiteSpace: 'normal' } } as const;

export function NutLayTuGvdm() {
  const [moTai, setMoTai] = useState<HTMLElement | null>(null);
  const mo = (duongDan: string) => {
    setMoTai(null);
    if (!moGvdm(duongDan)) baoNhanh('Trình duyệt đã chặn cửa sổ mới: cho phép mở cửa sổ bật lên rồi bấm lại.');
  };
  return (
    <>
      <Button
        variant="outlined"
        onClick={(e) => setMoTai(e.currentTarget)}
        startIcon={<CloudDownloadOutlined />}
        endIcon={<KeyboardArrowDown />}
      >
        Lấy từ Giáo Viên Đổi Mới
      </Button>
      <Menu anchorEl={moTai} open={!!moTai} onClose={() => setMoTai(null)} slotProps={{ paper: { sx: { maxWidth: 360 } } }}>
        <ListSubheader sx={{ lineHeight: 1.45, py: 1, whiteSpace: 'normal', color: MAU.dam }}>
          Chọn chỗ lấy đề. Trang giaoviendoimoi.com mở ở tab mới; làm theo dòng hướng dẫn nhỏ, đề tự chuyển về tab này để
          thầy cô xem lại rồi bấm Lưu.
        </ListSubheader>
        {MUC.map((m) => (
          <MenuItem key={m.duongDan} onClick={() => mo(m.duongDan)}>
            <ListItemText primary={m.ten} secondary={m.cach} secondaryTypographyProps={CHU_PHU} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem component="a" href="#de/word" onClick={() => setMoTai(null)}>
          <ListItemText
            primary="Tải lên file Word đã tải từ GVĐM"
            secondary="Đề tải về máy từ Tạo đề thi (nút Tải Word), đáp án tô đỏ hoặc gạch chân"
            secondaryTypographyProps={CHU_PHU}
          />
        </MenuItem>
      </Menu>
    </>
  );
}
