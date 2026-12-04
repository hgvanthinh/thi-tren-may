// Trang Đề kiểm tra: danh sách đề của mình, tạo đề mẫu (dữ liệu giả), xem trước như học sinh thấy (không đáp án).
import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { cauLoi } from '../../../core/utils/loi';
import { dsDe, taoDeMau, type DeCuaToi } from '../../../features/kho-de';
import { layDangCauClient } from '../../../question-types/registry.client';
import { Khoi, LOI_GV, TrangThaiTai, baoNhanh } from '../chung';

export function TrangDe({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<DeCuaToi[]>();
  const [loi, setLoi] = useState('');
  const [dangTao, setDangTao] = useState(false);
  const [xem, setXem] = useState<DeCuaToi>();

  const tai = useCallback(() => dsDe(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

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

  return (
    <Stack spacing={2}>
      <Khoi
        to
        tieuDe="Đề kiểm tra"
        phu="Kéo đề từ Giáo viên Đổi mới sẽ có ở bản sau. Bản này dùng đề mẫu (dữ liệu giả)."
        nut={<Button variant="contained" onClick={taoMau} disabled={dangTao}>{dangTao ? 'Đang tạo…' : 'Tạo đề mẫu'}</Button>}
      >
        <TrangThaiTai dangTai={!ds && !loi} loi={loi} trong={ds?.length === 0 && 'Chưa có đề nào. Bấm "Tạo đề mẫu".'}>
          <List disablePadding>
            {ds?.map((d) => {
              const cau = d.noiDung.nhom.flatMap((n) => n.cau);
              return (
                <ListItemButton key={d.id} selected={xem?.id === d.id} onClick={() => setXem(xem?.id === d.id ? undefined : d)} sx={{ borderRadius: 2 }}>
                  <ListItemText
                    primary={<b>{d.ten}</b>}
                    secondary={
                      <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
                        <Chip component="span" size="small" label={`${cau.length} câu`} />
                        {[...new Set(cau.map((c) => c.type))].map((t) => <Chip component="span" key={t} size="small" variant="outlined" color="primary" label={t} />)}
                        <Chip component="span" size="small" label={`${cau.reduce((t, c) => t + c.diem, 0)} điểm`} />
                      </Box>
                    }
                  />
                  <Typography variant="body2" color="text.secondary">{new Date(d.taoLuc).toLocaleDateString('vi-VN')}</Typography>
                </ListItemButton>
              );
            })}
          </List>
        </TrangThaiTai>
      </Khoi>
      {xem && <XemTruoc de={xem} />}
    </Stack>
  );
}

/** Xem trước như học sinh thấy: chỉ hiện đề, không hiện đáp án (đáp án chỉ tách ở máy chủ khi mở ca). */
function XemTruoc({ de }: { de: DeCuaToi }) {
  let so = 0;
  return (
    <Khoi tieuDe={`Xem trước: ${de.ten}`}>
      {de.noiDung.nhom.map((n, i) => (
        <Box key={i} sx={{ mb: 2 }}>
          {n.ngu_lieu?.text && (
            <Box sx={{ p: 2, mb: 1, bgcolor: 'grey.50', borderLeft: 4, borderColor: 'primary.main', borderRadius: 1, whiteSpace: 'pre-wrap' }}>
              {n.ngu_lieu.text}
            </Box>
          )}
          {n.cau.map((c) => (
            <Typography key={c.id} sx={{ mb: 1 }}>
              <b>Câu {++so}</b> ({c.diem} điểm, {layDangCauClient(c.type) ? c.type : 'dạng chưa hỗ trợ'}): {c.de}
            </Typography>
          ))}
        </Box>
      ))}
    </Khoi>
  );
}
