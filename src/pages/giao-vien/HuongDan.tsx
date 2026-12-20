import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import PlayCircleOutline from '@mui/icons-material/PlayCircleOutline';
import { MAU } from './chuDe';

const ID_VIDEO = 'CSdL9vp-3Rk';

/** Nút "Hướng dẫn sử dụng" trên đầu trang: mở hộp có video YouTube. */
export function NutHuongDan() {
  const [mo, setMo] = useState(false);
  return (
    <>
      <Button size="small" startIcon={<PlayCircleOutline />} onClick={() => setMo(true)} sx={{ mr: 1, color: MAU.chinh, fontWeight: 600 }}>
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Hướng dẫn sử dụng</Box>
        <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Hướng dẫn</Box>
      </Button>
      <Dialog open={mo} onClose={() => setMo(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Hướng dẫn sử dụng</DialogTitle>
        <DialogContent>
          {/* Chỉ tạo iframe khi hộp mở: đóng hộp là video dừng. */}
          <Box sx={{ position: 'relative', pt: '56.25%', borderRadius: 1, overflow: 'hidden', bgcolor: '#000' }}>
            <Box
              component="iframe"
              src={`https://www.youtube-nocookie.com/embed/${ID_VIDEO}?rel=0`}
              title="Video hướng dẫn sử dụng"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button component="a" href={`https://youtu.be/${ID_VIDEO}`} target="_blank" rel="noopener noreferrer">Mở trên YouTube</Button>
          <Button variant="contained" onClick={() => setMo(false)}>Đóng</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
