// Trang Lớp học, theo trang Lớp học của Chấm bài trên giấy (GVĐM): mỗi lớp một thẻ, nút chính "Bắt đầu" mở ca thi cho lớp đó.
// Tạo lớp bằng cách dán danh sách họ tên; số báo danh tự đánh theo tiền tố (HS001, HS002…), xem và sửa tay từng em ngay khi tạo; sửa tiền tố ở hộp Sửa lớp.
import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputBase from '@mui/material/InputBase';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Badge from '@mui/icons-material/BadgeOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { caDangMo, dsCaCuaLop, dsCaDangMo, type CaThi } from '../../../features/ca-thi';
import { taiBangDiemLop, taiDanhSachSbd } from '../../../features/xuat-excel';
import {
  apSbd, chuanSbd, chuanTienTo, docDanhSach, doiTienTo, dsHocSinh, dsLop, laTienTo, sbd, suaLop, taoLop, tienToCua, viTriSbdLoi, xoaLop,
  LOP_TOI_DA, TIEN_TO_MAC_DINH, type HocSinh, type HocSinhMoi, type KetQuaDoc, type Lop,
} from '../../../features/lop-hoc';
import { DauTrang, HopXacNhan, LOI_GV, LUOI_THE, The, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU, NEN_NUT_XANH } from '../chuDe';
import { HopBatDau } from '../ca-thi';

const LOP_GIA = ['Nguyễn Văn An', 'Trần Thị Bình', 'Lò Văn Chung', 'Giàng Thị Dung', 'Ma Văn Em'].join('\n');

export function TrangLop({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<Lop[]>();
  const [loi, setLoi] = useState('');
  const [taoMoi, setTaoMoi] = useState(false);
  const [xemMa, setXemMa] = useState<Lop>();
  const [batDau, setBatDau] = useState<Lop>();
  const [xoa, setXoa] = useState<Lop>();
  const [sua, setSua] = useState<Lop>();
  /** Ca đang mở theo lớp, để gắn chip đỏ trên thẻ. */
  const [caMo, setCaMo] = useState<Map<string, CaThi>>(new Map());

  const tai = useCallback(() => {
    dsLop(gvId).then(setDs, (e) => setLoi(cauLoi(e, LOI_GV)));
    dsCaDangMo(gvId).then((dsCa) => setCaMo(new Map(dsCa.map((c) => [c.lopId, c]))), () => setCaMo(new Map()));
  }, [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  const nutTao = (chu: string) => (
    <Button variant="contained" onClick={() => setTaoMoi(true)} sx={{ background: NEN_DAU }}>{chu}</Button>
  );

  return (
    <>
      <DauTrang
        tieuDe="Lớp học"
        phu={<>Bấm <b>Bắt đầu</b> trên thẻ lớp để mở ca thi. Chỉ lưu số báo danh và họ tên; dùng tên giả khi thử.</>}
        nut={nutTao('Tạo lớp mới')}
      />
      <TrangThaiTai dangTai={!ds && !loi} loi={loi}>
        {ds?.length === 0 ? (
          <TrongRong bieuTuong="🏫" tieuDe="Chưa có lớp nào" moTa="Tạo lớp bằng cách dán danh sách họ tên từ Excel; app tự đánh số báo danh." nut={nutTao('Tạo lớp đầu tiên')} />
        ) : (
          <Box sx={LUOI_THE}>
            {ds?.map((l) => (
              <The
                key={l.id}
                ten={l.ten}
                bieuTuong="🏫"
                nhan={`${l.soHs} học sinh`}
                chipNoiBat={caMo.has(l.id) ? { chu: 'Đang mở ca thi', href: '#theo-doi/' + caMo.get(l.id)!.id } : undefined}
                nenAnh="linear-gradient(135deg, #bbdefb 0%, #90caf9 100%)"
                moTa={`Năm học ${l.namHoc}`}
                nutChinh={{ chu: 'Bắt đầu', icon: <PlayArrow />, mau: NEN_NUT_XANH, onClick: () => setBatDau(l) }}
                nutPhu={
                  <>
                    <Button size="small" startIcon={<Badge />} onClick={() => setXemMa(l)} sx={{ color: '#2e7d32', fontSize: '0.8rem' }}>
                      Số báo danh
                    </Button>
                    <Button size="small" startIcon={<EditOutlined />} onClick={() => setSua(l)} sx={{ fontSize: '0.8rem' }}>
                      Sửa
                    </Button>
                    <Button size="small" color="error" startIcon={<DeleteOutline />} onClick={() => setXoa(l)} sx={{ fontSize: '0.8rem', ml: 'auto' }}>
                      Xoá
                    </Button>
                  </>
                }
              />
            ))}
          </Box>
        )}
      </TrangThaiTai>
      {taoMoi && <HopTaoLop gvId={gvId} onDong={() => setTaoMoi(false)} onXong={tai} />}
      {xemMa && <HopMaCaNhan gvId={gvId} lop={xemMa} onDong={() => setXemMa(undefined)} />}
      {batDau && <HopBatDau gvId={gvId} lop={batDau} onDong={() => setBatDau(undefined)} />}
      {sua && <HopSuaLop gvId={gvId} lop={sua} onDong={() => setSua(undefined)} onXong={tai} />}
      {xoa && <HopXoaLop gvId={gvId} lop={xoa} onDong={() => setXoa(undefined)} onXong={tai} />}
    </>
  );
}

/**
 * Xác nhận xoá lớp; lớp đã có ca thi thì mời tải bảng điểm (.zip, mỗi ca một tệp Excel) trước khi xoá.
 * Lớp còn ca đang mở: cảnh báo đỏ ở đầu hộp, khoá nút xoá. Lỗi khi xoá hiện ngay trong hộp, không đóng hộp.
 */
function HopXoaLop({ gvId, lop, onDong, onXong }: { gvId: string; lop: Lop; onDong(): void; onXong(): void }) {
  const [dsCa, setDsCa] = useState<CaThi[]>();
  const [dangTai, setDangTai] = useState(false);
  const [dangXoa, setDangXoa] = useState(false);
  const [loi, setLoi] = useState('');

  useEffect(() => {
    dsCaCuaLop(gvId, lop.id).then(setDsCa, (e) => {
      setDsCa([]);
      setLoi(cauLoi(e, LOI_GV));
    });
  }, [gvId, lop.id]);

  const soCa = dsCa?.length;
  const caMo = dsCa?.find((c) => caDangMo(c));

  const taiZip = async () => {
    setDangTai(true);
    try {
      await taiBangDiemLop(gvId, lop);
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangTai(false);
  };

  return (
    <HopXacNhan
      tieuDe={`Xoá lớp ${lop.ten}?`}
      nutDongY="Xoá lớp"
      nguyHiem
      dangLam={dangXoa || dangTai}
      khoaDongY={!dsCa || !!caMo}
      onHuy={onDong}
      onDongY={async () => {
        setDangXoa(true);
        setLoi('');
        try {
          const kq = await xoaLop(lop.id);
          baoNhanh(kq.soCa ? `Đã xoá lớp ${lop.ten} cùng ${kq.soCa} ca thi, ${kq.soBai} bài làm` : `Đã xoá lớp ${lop.ten}`);
          onXong();
          onDong();
        } catch (e) {
          setLoi(cauLoi(e, LOI_GV));
          setDangXoa(false);
        }
      }}
    >
      {caMo ? (
        <Alert
          severity="error"
          variant="filled"
          sx={{ mb: 2 }}
          action={<Button color="inherit" size="small" variant="outlined" href={'#theo-doi/' + caMo.id}>Đến ca thi</Button>}
        >
          <b>Chưa xoá được:</b> lớp đang có ca thi mở ({caMo.ten}). Kết thúc ca rồi xoá lớp.
        </Alert>
      ) : (
        loi && <Alert severity="error" variant="filled" sx={{ mb: 2 }}>{loi}</Alert>
      )}
      <Typography>
        Xoá hẳn lớp cùng {lop.soHs} học sinh và mọi ca thi, bài làm, bảng điểm của lớp. Không lấy lại được. Lớp còn ca đang mở thì phải kết thúc ca trước.
      </Typography>
      {soCa !== undefined && soCa > 0 && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Lớp có <b>{soCa} ca thi</b>. Tải bảng điểm về máy trước khi xoá.
          <Button size="small" variant="outlined" startIcon={<FileDownloadOutlined />} onClick={taiZip} disabled={dangTai || dangXoa} sx={{ mt: 1, display: 'flex' }}>
            {dangTai ? 'Đang tạo tệp…' : 'Tải bảng điểm (.zip)'}
          </Button>
        </Alert>
      )}
    </HopXacNhan>
  );
}

function HopTaoLop({ gvId, onDong, onXong }: { gvId: string; onDong(): void; onXong(): void }) {
  const [ten, setTen] = useState('8A');
  const [namHoc, setNamHoc] = useState('2026-2027');
  const [tienTo, setTienTo] = useState(TIEN_TO_MAC_DINH);
  const [chu, setChu] = useState('');
  /** SBD sửa tay, theo vị trí em trong danh sách. */
  const [sua, setSua] = useState<Record<number, string>>({});
  const [xacNhan, setXacNhan] = useState<KetQuaDoc>();
  const [dangLuu, setDangLuu] = useState(false);

  const doc = docDanhSach(chu, tienTo);
  const hocSinh = apSbd(doc.hocSinh, sua);
  const sbdLoi = viTriSbdLoi(hocSinh);
  const quaNhieu = hocSinh.length > LOP_TOI_DA;
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);
  const daSua = Object.keys(sua).some((i) => Number(i) < hocSinh.length);

  return (
    <Dialog
      open
      onClose={onDong}
      maxWidth="md"
      fullWidth
      slotProps={{ paper: { sx: { height: 'calc(100% - 32px)', maxHeight: 'calc(100% - 32px)', m: 2 } } }}
    >
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Tạo lớp mới</DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ pt: 1, alignItems: 'flex-start' }}>
          <TextField label="Tên lớp" value={ten} autoFocus onChange={(e) => setTen(e.target.value)} slotProps={{ htmlInput: { maxLength: 50 } }} />
          <TextField label="Năm học" value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" error={!namHocDung} />
          <OTienTo tienTo={tienTo} onDoi={setTienTo} />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ flex: 1, minHeight: 0 }}>
          <Stack spacing={1} sx={{ flex: 1, minHeight: 0 }}>
            <TextField
              label="Danh sách họ tên (dán từ Excel)"
              value={chu}
              onChange={(e) => setChu(e.target.value)}
              placeholder={'Nguyễn Văn An\nTrần Thị Bình'}
              multiline
              rows={6}
              helperText={`${hocSinh.length} học sinh · tối đa ${LOP_TOI_DA} · mỗi dòng một họ tên (cột STT, mã số tự bỏ qua)`}
              sx={{
                flex: 1,
                minHeight: 0,
                '& .MuiInputBase-root': { flex: 1, minHeight: 0, alignItems: 'stretch' },
                '& textarea': { height: '100% !important', overflow: 'auto !important' },
              }}
            />
            {quaNhieu && <Alert severity="warning">Một lớp tối đa {LOP_TOI_DA} học sinh.</Alert>}
            {doc.loi.map((l) => (
              <Alert key={l.dong} severity="error">Dòng {l.dong}: {l.lyDo}</Alert>
            ))}
          </Stack>
          <BangSbdMoi ten={ten} namHoc={namHoc} hocSinh={hocSinh} sbdLoi={sbdLoi} daSua={daSua} onSua={(i, v) => setSua((s) => ({ ...s, [i]: v }))} onDanhLai={() => setSua({})} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setChu(LOP_GIA)} sx={{ mr: 'auto' }}>Điền lớp giả 5 em</Button>
        <Button onClick={onDong}>Huỷ</Button>
        <Button
          variant="contained"
          disabled={!hocSinh.length || doc.loi.length > 0 || sbdLoi.size > 0 || quaNhieu || !namHocDung || !ten.trim() || !laTienTo(tienTo)}
          onClick={() => setXacNhan({ hocSinh, loi: doc.loi })}
          sx={{ background: NEN_DAU }}
        >
          Lưu lớp ({hocSinh.length} em)
        </Button>
      </DialogActions>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu lớp ${ten.trim()} với ${xacNhan.hocSinh.length} học sinh?`}
          nutDongY="Lưu lớp"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(undefined)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoLop(gvId, ten.trim(), namHoc, xacNhan);
              baoNhanh('Đã lưu lớp');
              onXong();
              onDong();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(undefined);
            }
          }}
        >
          <Typography>Mỗi em có một số báo danh riêng trong lớp. Xem và in danh sách ở nút "Số báo danh" trên thẻ lớp.</Typography>
        </HopXacNhan>
      )}
    </Dialog>
  );
}

/** Cột "Xem trước danh sách" khi tạo lớp, trình bày như tờ danh sách lớp; nháy vào ô SBD để sửa tay (trống hoặc trùng thì tô đỏ, chưa lưu được). */
function BangSbdMoi({ ten, namHoc, hocSinh, sbdLoi, daSua, onSua, onDanhLai }: {
  ten: string;
  namHoc: string;
  hocSinh: HocSinhMoi[];
  sbdLoi: Set<number>;
  daSua: boolean;
  onSua(i: number, sbd: string): void;
  onDanhLai(): void;
}) {
  const NEN_NHAT = 'rgba(102, 126, 234, 0.07)';
  const o = { borderBottom: '1px solid', borderColor: 'divider' };
  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden', bgcolor: 'background.paper', boxShadow: '0 2px 10px rgba(102, 126, 234, 0.12)' }}>
      <Box sx={{ background: NEN_DAU, color: '#fff', px: 2, py: 1.25 }}>
        <Typography sx={{ fontWeight: 700, fontSize: '1.05rem' }}>Xem trước danh sách</Typography>
        <Typography variant="body2" sx={{ opacity: 0.9 }}>
          Lớp {ten.trim() || '…'} · Năm học {namHoc || '…'} · {hocSinh.length} học sinh
        </Typography>
      </Box>
      {sbdLoi.size > 0 && (
        <Alert severity="error" sx={{ borderRadius: 0 }}>Có {sbdLoi.size} số báo danh trống hoặc trùng (ô đỏ). Sửa lại rồi lưu.</Alert>
      )}
      <TableContainer sx={{ flex: 1, minHeight: 160 }}>
        {hocSinh.length ? (
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: '#eef0fd', color: MAU.dam, fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 0.5, ...o } }}>
                <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                <TableCell sx={{ width: 150 }}>Số báo danh</TableCell>
                <TableCell>Họ và tên</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {hocSinh.map((h, i) => {
                const loi = sbdLoi.has(i);
                return (
                  <TableRow key={i} sx={{ '&:nth-of-type(even)': { bgcolor: NEN_NHAT }, '&:hover': { bgcolor: 'rgba(102, 126, 234, 0.14)' }, '& td': o }}>
                    <TableCell align="center" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                    <TableCell sx={{ py: 0.5 }}>
                      <InputBase
                        value={h.ma_hs}
                        onChange={(e) => onSua(i, chuanSbd(e.target.value))}
                        slotProps={{ input: { 'aria-label': `Số báo danh của ${h.ho_ten}`, maxLength: 30, title: 'Nháy để sửa số báo danh' } }}
                        sx={{
                          width: '100%',
                          px: 1,
                          borderRadius: 5,
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          letterSpacing: 1,
                          color: loi ? 'error.main' : MAU.dam,
                          border: 1,
                          borderColor: loi ? 'error.main' : 'transparent',
                          bgcolor: loi ? 'rgba(211, 47, 47, 0.08)' : 'rgba(102, 126, 234, 0.12)',
                          cursor: 'text',
                          '&:hover': { borderColor: loi ? 'error.main' : MAU.chinh },
                          '&.Mui-focused': { borderColor: loi ? 'error.main' : MAU.chinh, bgcolor: 'background.paper', boxShadow: '0 0 0 3px rgba(102, 126, 234, 0.2)' },
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 500 }}>{h.ho_ten}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <Stack sx={{ height: '100%', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center', color: 'text.secondary' }}>
            <Typography sx={{ fontSize: 40, lineHeight: 1 }}>📋</Typography>
            <Typography sx={{ mt: 1 }}>Dán danh sách họ tên bên cạnh,<br />số báo danh từng em hiện ở đây.</Typography>
          </Stack>
        )}
      </TableContainer>
      <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 0.5, borderTop: 1, borderColor: 'divider', bgcolor: MAU.nen, minHeight: 44 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>✏️ Nháy vào số báo danh để sửa.</Typography>
        {daSua && <Button size="small" onClick={onDanhLai}>Đánh lại tự động</Button>}
      </Stack>
    </Box>
  );
}

const baSbd = (tienTo: string) => `${sbd(tienTo, 1)}, ${sbd(tienTo, 2)}, ${sbd(tienTo, 3)}…`;

/** Ô tiền tố số báo danh, luôn ghi rõ SBD sẽ ra sao. `sbdCu`: lớp cũ chưa có tiền tố (SBD 01, 02…), để trống là giữ nguyên. */
function OTienTo({ tienTo, onDoi, sbdCu }: { tienTo: string; onDoi(t: string): void; sbdCu?: string[] }) {
  const giuCu = !!sbdCu && !tienTo;
  const nhac = giuCu
    ? `Lớp này chưa có tiền tố, số báo danh đang là ${sbdCu.slice(0, 3).join(', ')}… Để trống: giữ như cũ. Gõ tiền tố (ví dụ ${TIEN_TO_MAC_DINH}) để đổi thành ${baSbd(TIEN_TO_MAC_DINH)}`
    : laTienTo(tienTo)
      ? `Số báo danh sẽ là ${baSbd(tienTo)}`
      : `Tiền tố cần 2–4 chữ hoặc số, ví dụ ${TIEN_TO_MAC_DINH} → ${baSbd(TIEN_TO_MAC_DINH)}`;
  return (
    <TextField
      label="Tiền tố số báo danh"
      value={tienTo}
      placeholder={`Ví dụ: ${TIEN_TO_MAC_DINH}`}
      onChange={(e) => onDoi(chuanTienTo(e.target.value))}
      error={!giuCu && !laTienTo(tienTo)}
      helperText={nhac}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: 4, style: { fontFamily: 'monospace', fontWeight: 700, letterSpacing: 2 } } }}
    />
  );
}

/** Sửa tên lớp, năm học, tiền tố số báo danh. Đổi tiền tố thì đổi SBD cả lớp (giữ số thứ tự), nên chặn khi lớp đang có ca mở. */
function HopSuaLop({ gvId, lop, onDong, onXong }: { gvId: string; lop: Lop; onDong(): void; onXong(): void }) {
  const [hs, setHs] = useState<HocSinh[]>();
  const [caMo, setCaMo] = useState(false);
  const [loi, setLoi] = useState('');
  const [ten, setTen] = useState(lop.ten);
  const [namHoc, setNamHoc] = useState(lop.namHoc);
  const [tienTo, setTienTo] = useState('');
  const [cu, setCu] = useState('');
  const [xacNhan, setXacNhan] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);

  useEffect(() => {
    Promise.all([dsHocSinh(gvId, lop.id), dsCaCuaLop(gvId, lop.id)]).then(([h, ca]) => {
      const t = tienToCua(h.map((x) => x.maHs)) ?? '';
      setHs(h);
      setCu(t);
      setTienTo(t);
      setCaMo(ca.some((c) => caDangMo(c)));
    }, (e) => setLoi(cauLoi(e, LOI_GV)));
  }, [gvId, lop.id]);

  const doiSbd = tienTo !== cu;
  const moi = hs && doiSbd ? doiTienTo(hs, tienTo) : [];
  const viDu = hs?.length && moi.length ? `${hs.find((h) => h.id === moi[0].id)?.maHs} → ${moi[0].maHs}` : '';
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);
  /** Lớp cũ chưa có tiền tố: SBD hiện tại, xếp theo số, để ghi rõ trong ô tiền tố. */
  const sbdCu = !cu && hs ? hs.map((h) => h.maHs).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })) : undefined;
  const duocLuu = !!hs && !!ten.trim() && namHocDung && (!doiSbd || (laTienTo(tienTo) && !caMo));

  return (
    <Dialog open onClose={onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Sửa lớp {lop.ten}</DialogTitle>
      <DialogContent dividers>
        <TrangThaiTai dangTai={!hs && !loi} loi={loi}>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Stack direction="row" spacing={2}>
              <TextField label="Tên lớp" value={ten} onChange={(e) => setTen(e.target.value)} slotProps={{ htmlInput: { maxLength: 50 } }} />
              <TextField label="Năm học" value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" error={!namHocDung} />
            </Stack>
            <OTienTo tienTo={tienTo} onDoi={setTienTo} sbdCu={sbdCu} />
            {doiSbd && laTienTo(tienTo) && (caMo ? (
              <Alert severity="error">Lớp đang có ca thi mở. Kết thúc ca ở trang Theo dõi rồi mới đổi số báo danh.</Alert>
            ) : (
              <Alert severity="info">
                Số báo danh của cả {hs?.length} em sẽ đổi (ví dụ {viDu}){cu ? ', giữ số thứ tự' : ', đánh lại từ 001'}. In lại danh sách ở nút "Số báo danh" để phát cho học sinh.
              </Alert>
            ))}
          </Stack>
        </TrangThaiTai>
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Huỷ</Button>
        <Button variant="contained" disabled={!duocLuu} onClick={() => setXacNhan(true)} sx={{ background: NEN_DAU }}>Lưu</Button>
      </DialogActions>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu thay đổi lớp ${ten.trim()}?`}
          nutDongY="Lưu"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(false)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await suaLop(gvId, lop.id, ten.trim(), namHoc, moi);
              baoNhanh(doiSbd ? 'Đã lưu lớp và đổi số báo danh' : 'Đã lưu lớp');
              onXong();
              onDong();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(false);
            }
          }}
        >
          {doiSbd && <Typography>Số báo danh cả lớp đổi sang dạng {sbd(tienTo, 1)}. Bảng điểm các ca cũ cũng hiện số báo danh mới.</Typography>}
        </HopXacNhan>
      )}
    </Dialog>
  );
}

/** Bảng số báo danh để phát cho học sinh; nút In chỉ in hộp này (xem IN_HOP_THOAI ở khung trang). */
function HopMaCaNhan({ gvId, lop, onDong }: { gvId: string; lop: Lop; onDong(): void }) {
  const [hs, setHs] = useState<HocSinh[]>();
  const [loi, setLoi] = useState('');
  useEffect(() => {
    dsHocSinh(gvId, lop.id).then(setHs, (e) => setLoi(cauLoi(e, LOI_GV)));
  }, [gvId, lop.id]);

  return (
    <Dialog open onClose={onDong} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Lớp {lop.ten}: số báo danh để phát cho học sinh</DialogTitle>
      <DialogContent dividers>
        <TrangThaiTai dangTai={!hs && !loi} loi={loi}>
          <TableContainer sx={{ maxHeight: 480 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Số báo danh</TableCell>
                  <TableCell>Họ và tên</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {hs?.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{h.maHs}</TableCell>
                    <TableCell>{h.hoTen}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TrangThaiTai>
      </DialogContent>
      <DialogActions>
        <Button onClick={onDong}>Đóng</Button>
        <Button variant="outlined" disabled={!hs?.length} startIcon={<FileDownloadOutlined />} onClick={() => hs && taiDanhSachSbd(lop, hs)}>
          Xuất Excel
        </Button>
        <Button variant="contained" disabled={!hs} onClick={() => print()} sx={{ background: NEN_DAU }}>In</Button>
      </DialogActions>
    </Dialog>
  );
}
