// Trang Kết quả: điểm thang 10 + điểm thô (bài được chấm ngay lúc nộp, ở máy chủ); chấm lại cả ca;
// chấp nhận thêm cách viết cho câu trả lời ngắn (cả ca được chấm lại).
import { useEffect, useMemo, useState } from 'react';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import PrintOutlined from '@mui/icons-material/PrintOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import LinearProgress from '@mui/material/LinearProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { cauLoi } from '../../../core/utils/loi';
import { quyThang10 } from '../../../core/utils/diem';
import { dsHocSinh, type HocSinh } from '../../../features/lop-hoc';
import { chamCa, layDeDongBang, ngheBaiLam, ngheCa, themDapAn, type BaiLam, type CaThi } from '../../../features/ca-thi';
import { baiConDo, tomTat } from '../../../features/theo-doi';
import { taiBangDiemCa } from '../../../features/xuat-excel';
import { sttCau } from '../../../features/lam-bai';
import { HopXacNhan, Khoi, LOI_GV, baoNhanh } from '../chung';
import { InBaiLam } from './InBaiLam';

interface VietKhac {
  cau: string;
  viet: string;
  so: number;
}

/** Câu trả lời ngắn bị chấm 0, gom theo cách viết, để giáo viên xem có nên chấp nhận không. */
function cauVietKhac(bai: BaiLam[]): VietKhac[] {
  const dem = new Map<string, VietKhac>();
  for (const b of bai) {
    if (b.trangThai !== 'da_nop' || !b.chiTiet) continue;
    for (const [cau, tl] of Object.entries(b.baiLam ?? {})) {
      const viet = (tl.a as { viet?: unknown } | null)?.viet;
      if (tl.type !== 'tra-loi-ngan' || typeof viet !== 'string' || !viet.trim() || b.chiTiet[cau]?.tiLe !== 0) continue;
      const v = viet.trim().toLowerCase();
      const k = cau + '|' + v;
      dem.set(k, { cau, viet: v, so: (dem.get(k)?.so ?? 0) + 1 });
    }
  }
  return [...dem.values()].sort((a, b) => b.so - a.so).slice(0, 30);
}

const so = (x: number) => x.toLocaleString('vi-VN');

export function TrangKetQua({ gvId, caId }: { gvId: string; caId: string }) {
  const [ca, setCa] = useState<CaThi | null>();
  const [bai, setBai] = useState<BaiLam[]>([]);
  const [hs, setHs] = useState<HocSinh[]>();
  const [loi, setLoi] = useState('');
  const [dangCham, setDangCham] = useState(false);
  const [chapNhan, setChapNhan] = useState<VietKhac>();
  const [dangChapNhan, setDangChapNhan] = useState(false);
  const [moIn, setMoIn] = useState(false);
  const [soCau, setSoCau] = useState<Record<string, number>>({});

  useEffect(() => {
    const bao = (e: unknown) => setLoi(cauLoi(e, LOI_GV));
    const huyCa = ngheCa(caId, setCa, bao);
    const huyBai = ngheBaiLam(gvId, caId, setBai, bao);
    return () => {
      huyCa();
      huyBai();
    };
  }, [gvId, caId]);

  const lopId = ca?.lopId;
  useEffect(() => {
    if (!lopId) return;
    dsHocSinh(gvId, lopId).then(setHs, (e) => setLoi(cauLoi(e, LOI_GV)));
  }, [gvId, lopId]);

  const snapId = ca?.snapId;
  useEffect(() => {
    if (!snapId) return;
    // Không đọc được đề thì vẫn hiện mã câu như trước.
    layDeDongBang(snapId).then((d) => setSoCau(d ? sttCau(d.banHs) : {}), () => undefined);
  }, [snapId]);

  // Trang điểm không cần "mất kết nối": đưa giờ 0 để không dòng nào bị tính mất kết nối.
  const ds = useMemo(() => (hs ? tomTat(hs, bai, 0) : []), [hs, bai]);
  const viet = useMemo(() => cauVietKhac(bai), [bai]);

  if (ca === null) return <Alert severity="warning">Không tìm thấy ca này.</Alert>;
  if (!ca || !hs) return loi ? <Alert severity="error">{loi}</Alert> : <LinearProgress />;

  const daNop = ds.filter((d) => d.trangThai === 'da_nop');
  // Đề có tự luận/thực hành: điểm máy chỉ là một phần đề nên không quy về thang 10.
  const ngoaiMay = ca.diemNgoaiMay ?? 0;
  const chuaCham = daNop.filter((d) => !d.daCham).length;

  const chamLai = async () => {
    setDangCham(true);
    try {
      baoNhanh(`Đã chấm lại ${(await chamCa(caId)).soBai} bài`);
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangCham(false);
  };

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Khoi
          to
          tieuDe="Kết quả"
          phu={
            <>
              {ca.ten} · {daNop.length} bài đã nộp{chuaCham > 0 && ` · ${chuaCham} bài chưa chấm được`}
              {loi && <Typography component="span" color="error"> · {loi}</Typography>}
            </>
          }
          nut={
            <>
              <Button variant="outlined" href="#ket-qua">← Các ca thi</Button>
              {(ca.trangThai === 'mo' || baiConDo(ca, bai) > 0) && (
                <Button variant="outlined" href={'#theo-doi/' + caId}>{ca.trangThai === 'mo' ? 'Theo dõi phòng thi' : 'Chốt bài còn dở'}</Button>
              )}
              <Button variant="outlined" onClick={chamLai} disabled={dangCham}>{dangCham ? 'Đang chấm…' : 'Chấm lại cả ca'}</Button>
              <Button variant="outlined" startIcon={<PrintOutlined />} onClick={() => setMoIn(true)}>Xuất bài làm (PDF)</Button>
              <Button variant="contained" startIcon={<FileDownloadOutlined />} onClick={() => taiBangDiemCa(ca, hs, bai)}>Xuất Excel</Button>
            </>
          }
        >
          {ngoaiMay > 0 && (
            <Alert severity="warning" sx={{ mb: 1 }}>
              Đề có thêm <b>{so(ngoaiMay)} điểm</b> tự luận/thực hành học sinh làm ngoài phần mềm: bảng dưới chỉ là điểm phần trên máy (tối đa {so(ca.diemToiDa)}).
              Thầy cô chấm phần còn lại rồi cộng; file Excel có sẵn cột để ghi.
            </Alert>
          )}
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell align="right">STT</TableCell>
                  <TableCell>Họ và tên</TableCell>
                  <TableCell>Trạng thái</TableCell>
                  {ngoaiMay === 0 && <TableCell align="right">Điểm (thang 10)</TableCell>}
                  <TableCell align="right">{ngoaiMay > 0 ? 'Điểm trên máy' : 'Điểm thô'}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ds.map((d, i) => (
                  <TableRow key={d.hocSinhId} hover>
                    <TableCell align="right">{i + 1}</TableCell>
                    <TableCell>{d.hoTen}</TableCell>
                    <TableCell>
                      {d.trangThai === 'da_nop' ? (
                        <Chip size="small" color={d.daCham ? 'success' : 'warning'} label={d.daCham ? 'Đã chấm' : 'Chưa chấm'} />
                      ) : (
                        <Chip size="small" label={d.trangThai === 'chua_vao' ? 'Không thi' : 'Chưa nộp'} />
                      )}
                    </TableCell>
                    {ngoaiMay === 0 && (
                      <TableCell align="right">
                        <b>{d.daCham && d.diemToiDa ? so(quyThang10(Number(d.diem), Number(d.diemToiDa))) : ''}</b>
                      </TableCell>
                    )}
                    <TableCell align="right">{d.daCham ? `${so(Number(d.diem))}/${so(Number(d.diemToiDa))}` : ''}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Khoi>
      </Grid>
      <Grid size={{ xs: 12, lg: 4 }}>
        <Khoi tieuDe="Trả lời ngắn bị chấm sai" phu='Nếu cách viết của học sinh cũng đúng, bấm "Chấp nhận": cả ca được chấm lại.'>
          {viet.length === 0 && <Typography color="text.secondary">Không có.</Typography>}
          <List dense disablePadding>
            {viet.map((v) => (
              <ListItem key={v.cau + v.viet} divider secondaryAction={<Button size="small" onClick={() => setChapNhan(v)}>Chấp nhận</Button>} sx={{ pr: 12 }}>
                <ListItemText primary={<>Câu {soCau[v.cau] ?? v.cau}: “<b>{v.viet}</b>”</>} secondary={`${v.so} em`} />
              </ListItem>
            ))}
          </List>
        </Khoi>
      </Grid>
      {moIn && <InBaiLam gvId={gvId} ca={ca} ds={ds} bai={bai} onDong={() => setMoIn(false)} />}
      {chapNhan && (
        <HopXacNhan
          tieuDe={`Chấp nhận “${chapNhan.viet}” cho câu ${soCau[chapNhan.cau] ?? chapNhan.cau}?`}
          nutDongY="Chấp nhận và chấm lại"
          dangLam={dangChapNhan}
          onHuy={() => setChapNhan(undefined)}
          onDongY={async () => {
            setDangChapNhan(true);
            try {
              await themDapAn(caId, chapNhan.cau, chapNhan.viet);
              baoNhanh('Đã chấp nhận và chấm lại');
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
            }
            setDangChapNhan(false);
            setChapNhan(undefined);
          }}
        >
          <Typography>Mọi bài của ca có cách viết này sẽ được tính đúng.</Typography>
        </HopXacNhan>
      )}
    </Grid>
  );
}
