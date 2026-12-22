// Hộp cắt hình: kéo chuột (hoặc ngón tay) trên hình để chọn vùng giữ lại, bấm "Cắt".
import { useRef, useState, type PointerEvent } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import type { VungCat } from '../../../features/kho-de';

const kep = (x: number) => Math.min(1, Math.max(0, x));

export function CatAnh({ src, onXong }: { src: string; onXong(v: VungCat | null): void }) {
  const khung = useRef<HTMLDivElement>(null);
  const [goc, setGoc] = useState<{ x: number; y: number }>();
  const [v, setV] = useState<VungCat>();
  const diem = (e: PointerEvent) => {
    const r = khung.current!.getBoundingClientRect();
    return { x: kep((e.clientX - r.left) / r.width), y: kep((e.clientY - r.top) / r.height) };
  };
  const keo = (e: PointerEvent) => {
    if (!goc) return;
    const d = diem(e);
    setV({ x: Math.min(goc.x, d.x), y: Math.min(goc.y, d.y), w: Math.abs(d.x - goc.x), h: Math.abs(d.y - goc.y) });
  };
  const du = v && v.w > 0.02 && v.h > 0.02;
  return (
    <Dialog open onClose={() => onXong(null)} maxWidth="md">
      <DialogTitle>Cắt hình</DialogTitle>
      <DialogContent>
        <Typography sx={{ mb: 1, color: 'text.secondary' }}>Kéo chuột trên hình để chọn phần muốn giữ lại.</Typography>
        <Box
          ref={khung}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setGoc(diem(e));
            setV(undefined);
          }}
          onPointerMove={keo}
          onPointerUp={() => setGoc(undefined)}
          sx={{ position: 'relative', display: 'inline-block', overflow: 'hidden', cursor: 'crosshair', touchAction: 'none', userSelect: 'none', lineHeight: 0 }}
        >
          <img src={src} alt="Hình cần cắt" draggable={false} style={{ maxWidth: '100%', maxHeight: '60vh', display: 'block' }} />
          {v && (
            <Box
              sx={{
                position: 'absolute', left: `${v.x * 100}%`, top: `${v.y * 100}%`, width: `${v.w * 100}%`, height: `${v.h * 100}%`,
                border: '2px dashed #1976d2', boxShadow: '0 0 0 9999px rgba(0,0,0,.45)', pointerEvents: 'none',
              }}
            />
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => onXong(null)}>Huỷ</Button>
        <Button variant="contained" disabled={!du} onClick={() => onXong(v!)}>Cắt</Button>
      </DialogActions>
    </Dialog>
  );
}
