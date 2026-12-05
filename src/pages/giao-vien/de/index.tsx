// Trang Đề kiểm tra: đề của mình dạng thẻ (như Bộ câu hỏi của GVĐM), tạo đề mẫu (dữ liệu giả),
// xem trước như học sinh thấy (không đáp án).
import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Visibility from '@mui/icons-material/VisibilityOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { dsDe, taoDeMau, type DeCuaToi } from '../../../features/kho-de';
import { layDangCauClient } from '../../../question-types/registry.client';
import { DauTrang, LOI_GV, LUOI_THE, The, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU } from '../chuDe';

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
          <Box sx={LUOI_THE}>
            {ds?.map((d) => {
              const cau = d.noiDung.nhom.flatMap((n) => n.cau);
              return (
                <The
                  key={d.id}
                  ten={d.ten}
                  bieuTuong="📋"
                  nhan={`${cau.length} câu · ${cau.reduce((t, c) => t + c.diem, 0)} điểm`}
                  nenAnh="linear-gradient(135deg, #e1bee7 0%, #ce93d8 100%)"
                  moTa={
                    <Box component="span" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                      {[...new Set(cau.map((c) => c.type))].map((t) => <Chip key={t} size="small" variant="outlined" color="primary" label={t} />)}
                      <span>· {new Date(d.taoLuc).toLocaleDateString('vi-VN')}</span>
                    </Box>
                  }
                  nutChinh={{ chu: 'Xem trước', icon: <Visibility />, onClick: () => setXem(d) }}
                />
              );
            })}
          </Box>
        )}
      </TrangThaiTai>
      {xem && <XemTruoc de={xem} onDong={() => setXem(undefined)} />}
    </>
  );
}

/** Xem trước như học sinh thấy: chỉ hiện đề, không hiện đáp án (đáp án chỉ tách ở máy chủ khi mở ca). */
function XemTruoc({ de, onDong }: { de: DeCuaToi; onDong(): void }) {
  let so = 0;
  return (
    <Dialog open onClose={onDong} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Xem trước: {de.ten}</DialogTitle>
      <DialogContent dividers>
        {de.noiDung.nhom.map((n, i) => (
          <Stack key={i} sx={{ mb: 2 }}>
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
          </Stack>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Đóng</Button>
      </DialogActions>
    </Dialog>
  );
}
