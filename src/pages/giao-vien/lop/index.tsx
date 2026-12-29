// Trang Lớp học, theo trang Lớp học của Chấm bài trên giấy (GVĐM): mỗi lớp một thẻ, nút chính "Bắt đầu" mở ca thi cho lớp đó.
// Tạo lớp bằng cách dán danh sách họ tên hoặc chọn file Excel (có file mẫu, cột SBD tuỳ chọn); số báo danh tự đánh theo tiền tố (HS001, HS002…), xem và sửa tay từng em ngay khi tạo; hộp Sửa lớp sửa tiền tố và danh sách (sửa họ tên, thêm, xoá em).
import { useCallback, useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormHelperText from '@mui/material/FormHelperText';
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
import GroupAddOutlined from '@mui/icons-material/GroupAddOutlined';
import PersonAddAlt1Outlined from '@mui/icons-material/PersonAddAlt1Outlined';
import Undo from '@mui/icons-material/Undo';
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined';
import { cauLoi } from '../../../core/utils/loi';
import { caDangMo, dsCaCuaLop, dsCaDangMo, type CaThi } from '../../../features/ca-thi';
import { docXlsx, taiBangDiemLop, taiDanhSachSbd, taiMauLop } from '../../../features/xuat-excel';
import {
  apSbd, chuyenSbdSua, chuanSbd, chuanSoDau, chuanTienTo, docDanhSach, dsHocSinh, dsLop, laTienTo, loiSoDau, sbd, soThaoTacSua, suaDanhSach, suaLop, taoLop, tienToCua, tuBangExcel, viTriSbdLoi, xoaLop,
  LOP_TOI_DA, TIEN_TO_MAC_DINH, type HocSinh, type HocSinhMoi, type KetQuaDoc, type Lop,
} from '../../../features/lop-hoc';
import { DauTrang, HopXacNhan, LOI_GV, LUOI_THE, The, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU, NEN_NUT_XANH } from '../chuDe';
import { HopBatDau } from '../ca-thi';

const LOP_GIA = ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Ngọc Hân', 'Phạm Đức Huy', 'Hoàng Thu Trang'].join('\n');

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
    <Button variant="contained" startIcon={<GroupAddOutlined />} onClick={() => setTaoMoi(true)} sx={{ background: NEN_DAU }}>{chu}</Button>
  );

  return (
    <>
      <DauTrang
        tieuDe="Lớp học"
        phu={<>Bấm <b>Bắt đầu</b> trên thẻ lớp để mở ca thi. Chỉ lưu số báo danh và họ tên; dùng tên giả khi thử.</>}
        nutPhai={(!!ds?.length || !!loi) && nutTao('Tạo lớp mới')}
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
                nenAnh="linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)"
                moTa={l.namHoc}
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
  const [soDau, setSoDau] = useState('001');
  const [chu, setChu] = useState('');
  /** SBD sửa tay, theo vị trí em trong danh sách. */
  const [sua, setSua] = useState<Record<number, string>>({});
  const [xacNhan, setXacNhan] = useState<KetQuaDoc>();
  const [dangLuu, setDangLuu] = useState(false);
  const [loiExcel, setLoiExcel] = useState('');

  const doc = docDanhSach(chu, tienTo, Number(soDau) || 1);
  const soDauLoi = loiSoDau(soDau, doc.hocSinh.length);
  const hocSinh = apSbd(doc.hocSinh, sua);
  const sbdLoi = viTriSbdLoi(hocSinh);
  const quaNhieu = hocSinh.length > LOP_TOI_DA;
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);
  const daSua = Object.keys(sua).some((i) => Number(i) < hocSinh.length);

  function doiDanhSach(moi: string) {
    setSua((s) => chuyenSbdSua(doc.hocSinh, docDanhSach(moi, tienTo, Number(soDau) || 1).hocSinh, s));
    setChu(moi);
  }

  /** File Excel: họ tên đổ vào ô danh sách, SBD có trong file thành SBD sửa tay (ô SBD trống thì tự đánh theo tiền tố). */
  async function nhapExcel(e: ChangeEvent<HTMLInputElement>) {
    const tep = e.target.files?.[0];
    e.target.value = '';
    if (!tep) return;
    setLoiExcel('');
    try {
      const kq = tuBangExcel(docXlsx(await tep.arrayBuffer()));
      if ('loi' in kq) return setLoiExcel(kq.loi);
      setChu(kq.ten.join('\n'));
      setSua(Object.fromEntries(kq.sbd.flatMap((s, i) => (s ? [[i, s]] : []))));
      baoNhanh(`Đã đọc ${kq.ten.length} học sinh từ ${tep.name}`);
    } catch (loi) {
      setLoiExcel(loi instanceof Error ? loi.message : 'Không đọc được file.');
    }
  }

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
          <OTienTo tienTo={tienTo} onDoi={setTienTo} soDau={Number(soDau) || 1} loiThem={soDauLoi}>
            <TextField
              label="SBD bắt đầu"
              value={soDau}
              onChange={(e) => setSoDau(chuanSoDau(e.target.value))}
              onBlur={() => soDau && setSoDau(soDau.padStart(3, '0'))}
              error={!!soDauLoi}
              sx={{ width: 130, flexShrink: 0 }}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'numeric', maxLength: 3, style: { fontFamily: 'monospace', fontWeight: 700, letterSpacing: 2 } } }}
            />
          </OTienTo>
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ flex: 1, minHeight: 0 }}>
          <Stack spacing={1} sx={{ flex: 1, minHeight: 0 }}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="outlined" size="small" component="label" startIcon={<UploadFileOutlined />}>
                Chọn file Excel
                <input type="file" accept=".xlsx" hidden onChange={nhapExcel} />
              </Button>
              <Button size="small" startIcon={<FileDownloadOutlined />} onClick={taiMauLop}>Tải mẫu Excel</Button>
              <Typography variant="caption" color="text.secondary">hoặc dán danh sách vào ô dưới</Typography>
            </Stack>
            {loiExcel && <Alert severity="error" onClose={() => setLoiExcel('')}>{loiExcel}</Alert>}
            <TextField
              label="Danh sách họ tên (dán từ Excel)"
              value={chu}
              onChange={(e) => doiDanhSach(e.target.value)}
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
        <Button onClick={() => doiDanhSach(LOP_GIA)} sx={{ mr: 'auto' }}>Điền lớp giả 5 em</Button>
        <Button onClick={onDong}>Huỷ</Button>
        <Button
          variant="contained"
          disabled={!hocSinh.length || doc.loi.length > 0 || sbdLoi.size > 0 || !!soDauLoi || quaNhieu || !namHocDung || !ten.trim() || !laTienTo(tienTo)}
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

const baSbd = (tienTo: string, dau = 1) => `${sbd(tienTo, dau)}, ${sbd(tienTo, dau + 1)}, ${sbd(tienTo, dau + 2)}…`;

/** Ô tiền tố số báo danh, luôn ghi rõ SBD sẽ ra sao. `sbdCu`: lớp cũ chưa có tiền tố (SBD 01, 02…), để trống là giữ nguyên.
 *  Khi tạo lớp: `children` là ô "SBD bắt đầu" (`soDau`) đứng cạnh, dòng nhắc nằm chung dưới cả hai ô cho khỏi xuống dòng; `loiThem` là lỗi của ô đó. */
function OTienTo({ tienTo, onDoi, sbdCu, soDau = 1, loiThem, children }: {
  tienTo: string;
  onDoi(t: string): void;
  sbdCu?: string[];
  soDau?: number;
  loiThem?: string;
  children?: ReactNode;
}) {
  const giuCu = !!sbdCu && !tienTo;
  const loiTienTo = !giuCu && !laTienTo(tienTo);
  const nhac = giuCu
    ? `Lớp này chưa có tiền tố, số báo danh đang là ${sbdCu.slice(0, 3).join(', ')}… Để trống: giữ như cũ. Gõ tiền tố (ví dụ ${TIEN_TO_MAC_DINH}) để đổi thành ${baSbd(TIEN_TO_MAC_DINH)}`
    : loiTienTo
      ? `Tiền tố cần 2–4 chữ hoặc số, ví dụ ${TIEN_TO_MAC_DINH} → ${baSbd(TIEN_TO_MAC_DINH)}`
      : loiThem ?? `Số báo danh sẽ là ${baSbd(tienTo, soDau)}`;
  const o = (
    <TextField
      label="Tiền tố số báo danh"
      value={tienTo}
      placeholder={`Ví dụ: ${TIEN_TO_MAC_DINH}`}
      onChange={(e) => onDoi(chuanTienTo(e.target.value))}
      error={loiTienTo}
      helperText={children ? undefined : nhac}
      sx={children ? { width: 180, flexShrink: 0 } : undefined}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: 4, style: { fontFamily: 'monospace', fontWeight: 700, letterSpacing: 2 } } }}
    />
  );
  if (!children) return o;
  return (
    <Box sx={{ flexShrink: 0 }}>
      <Stack direction="row" spacing={2}>{o}{children}</Stack>
      <FormHelperText error={loiTienTo || !!loiThem} sx={{ mx: 1.75 }}>{nhac}</FormHelperText>
    </Box>
  );
}

/** Ô sửa chữ trong bảng danh sách (SBD khi tạo lớp, họ tên khi sửa lớp): nền nhạt, viền khi rê chuột, đỏ khi lỗi. */
const oSua = (loi: boolean) => ({
  width: '100%',
  px: 1,
  borderRadius: 5,
  border: 1,
  borderColor: loi ? 'error.main' : 'transparent',
  bgcolor: loi ? 'rgba(211, 47, 47, 0.08)' : 'rgba(102, 126, 234, 0.08)',
  cursor: 'text',
  '&:hover': { borderColor: loi ? 'error.main' : MAU.chinh },
  '&.Mui-focused': { borderColor: loi ? 'error.main' : MAU.chinh, bgcolor: 'background.paper', boxShadow: '0 0 0 3px rgba(102, 126, 234, 0.2)' },
  '&.Mui-disabled': { bgcolor: 'transparent', border: 0 },
});

/**
 * Sửa tên lớp, năm học, tiền tố số báo danh và danh sách học sinh (sửa họ tên, xoá em, thêm em mới với SBD nối tiếp).
 * Lớp đang có ca mở thì chặn đổi SBD và sửa danh sách (chỉ sửa được tên lớp, năm học).
 * Em bị xoá mà đã có bài ở ca cũ: bài vẫn giữ, bảng điểm ca cũ vẫn có dòng của em (xem tomTat).
 */
function HopSuaLop({ gvId, lop, onDong, onXong }: { gvId: string; lop: Lop; onDong(): void; onXong(): void }) {
  const [hs, setHs] = useState<HocSinh[]>();
  const [caMo, setCaMo] = useState(false);
  const [loi, setLoi] = useState('');
  const [ten, setTen] = useState(lop.ten);
  const [namHoc, setNamHoc] = useState(lop.namHoc);
  const [tienTo, setTienTo] = useState('');
  const [cu, setCu] = useState('');
  const [tenMoi, setTenMoi] = useState<Record<string, string>>({});
  const [xoa, setXoa] = useState<Set<string>>(new Set());
  const [them, setThem] = useState<{ k: number; ten: string }[]>([]);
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
  const kq = suaDanhSach(hs ?? [], { tenMoi, xoa, them: them.map((t) => t.ten), tienTo: laTienTo(tienTo) ? tienTo : undefined, doiSbd });
  const maMoi = new Map(kq.capNhat.flatMap((x) => (x.maHs ? [[x.id, x.maHs] as const] : [])));
  const viDu = kq.capNhat.find((x) => x.maHs);
  const soSuaTen = kq.capNhat.filter((x) => x.hoTen !== undefined).length;
  const suaDs = soSuaTen + kq.xoa.length + kq.them.length > 0;
  const namHocDung = /^\d{4}-\d{4}$/.test(namHoc);
  /** Lớp cũ chưa có tiền tố: SBD hiện tại, xếp theo số, để ghi rõ trong ô tiền tố. */
  const sbdCu = !cu && hs ? hs.map((h) => h.maHs).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })) : undefined;
  const quaNhieu = kq.soHs > LOP_TOI_DA || soThaoTacSua(kq) > 500;
  const duocLuu = !!hs && !!ten.trim() && namHocDung && (!doiSbd || laTienTo(tienTo)) && !(caMo && (doiSbd || suaDs))
    && kq.tenLoi.size === 0 && kq.soHs > 0 && !quaNhieu;
  const khoaDs = caMo;

  const themDong = () => setThem((t) => [...t, { k: Date.now() + Math.random(), ten: '' }]);
  const doiXoa = (id: string) => setXoa((s) => {
    const x = new Set(s);
    if (!x.delete(id)) x.add(id);
    return x;
  });

  const NEN_NHAT = 'rgba(102, 126, 234, 0.07)';
  const o = { borderBottom: '1px solid', borderColor: 'divider' };

  return (
    <Dialog
      open
      onClose={onDong}
      maxWidth="md"
      fullWidth
      slotProps={{ paper: { sx: { height: 'calc(100% - 32px)', maxHeight: 'calc(100% - 32px)', m: 2 } } }}
    >
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>Sửa lớp {lop.ten}</DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column' }}>
        <TrangThaiTai dangTai={!hs && !loi} loi={loi}>
          <Stack spacing={2} sx={{ pt: 1, flex: 1, minHeight: 0 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: 'flex-start' }}>
              <TextField label="Tên lớp" value={ten} onChange={(e) => setTen(e.target.value)} slotProps={{ htmlInput: { maxLength: 50 } }} />
              <TextField label="Năm học" value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" error={!namHocDung} />
              <OTienTo tienTo={tienTo} onDoi={setTienTo} sbdCu={sbdCu} />
            </Stack>
            {caMo && (
              <Alert severity="error">Lớp đang có ca thi mở: chưa sửa được danh sách và số báo danh. Kết thúc ca ở trang Theo dõi rồi sửa.</Alert>
            )}
            {!caMo && doiSbd && laTienTo(tienTo) && viDu && (
              <Alert severity="info">
                Số báo danh của cả lớp sẽ đổi (ví dụ {hs?.find((h) => h.id === viDu.id)?.maHs} → {viDu.maHs}){cu ? ', giữ số thứ tự' : ', đánh lại từ 001'}. In lại danh sách ở nút "Số báo danh" để phát cho học sinh.
              </Alert>
            )}
            {quaNhieu && <Alert severity="warning">Một lớp tối đa {LOP_TOI_DA} học sinh; mỗi lần lưu tối đa 500 thay đổi. Lưu bớt rồi sửa tiếp.</Alert>}
            {hs && kq.soHs === 0 && <Alert severity="warning">Lớp phải còn ít nhất 1 học sinh. Muốn bỏ cả lớp thì dùng nút Xoá trên thẻ lớp.</Alert>}
            <Box sx={{ flex: 1, minHeight: 200, display: 'flex', flexDirection: 'column', border: 1, borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
              <TableContainer sx={{ flex: 1 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow sx={{ '& th': { bgcolor: '#eef0fd', color: MAU.dam, fontWeight: 700, fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: 0.5, ...o } }}>
                      <TableCell align="center" sx={{ width: 56 }}>STT</TableCell>
                      <TableCell sx={{ width: 130 }}>Số báo danh</TableCell>
                      <TableCell>Họ và tên</TableCell>
                      <TableCell sx={{ width: 110 }} />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {hs?.map((h, i) => {
                      const biXoa = xoa.has(h.id);
                      return (
                        <TableRow key={h.id} sx={{ '&:nth-of-type(even)': { bgcolor: NEN_NHAT }, '& td': o, opacity: biXoa ? 0.55 : 1 }}>
                          <TableCell align="center" sx={{ color: 'text.secondary' }}>{i + 1}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: MAU.dam, textDecoration: biXoa ? 'line-through' : 'none' }}>
                            {maMoi.get(h.id) ?? h.maHs}
                          </TableCell>
                          <TableCell sx={{ py: 0.5 }}>
                            {biXoa ? (
                              <Typography sx={{ px: 1, textDecoration: 'line-through' }}>{h.hoTen}</Typography>
                            ) : (
                              <InputBase
                                value={tenMoi[h.id] ?? h.hoTen}
                                disabled={khoaDs}
                                onChange={(e) => setTenMoi((t) => ({ ...t, [h.id]: e.target.value }))}
                                slotProps={{ input: { 'aria-label': `Họ tên của ${h.maHs}`, maxLength: 100, title: 'Nháy để sửa họ tên' } }}
                                sx={oSua(kq.tenLoi.has(h.id))}
                              />
                            )}
                          </TableCell>
                          <TableCell align="right" sx={{ py: 0.5 }}>
                            {!khoaDs && (biXoa ? (
                              <Button size="small" startIcon={<Undo />} onClick={() => doiXoa(h.id)}>Giữ lại</Button>
                            ) : (
                              <Button size="small" color="error" startIcon={<DeleteOutline />} onClick={() => doiXoa(h.id)}>Xoá</Button>
                            ))}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {them.map((t, i) => (
                      <TableRow key={t.k} sx={{ bgcolor: 'rgba(46, 125, 50, 0.07)', '& td': o }}>
                        <TableCell align="center" sx={{ color: '#2e7d32', fontWeight: 700, fontSize: '0.75rem' }}>Mới</TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#2e7d32' }}>{kq.them[i]?.ma_hs}</TableCell>
                        <TableCell sx={{ py: 0.5 }}>
                          <InputBase
                            autoFocus
                            value={t.ten}
                            placeholder="Gõ họ tên học sinh mới"
                            onChange={(e) => setThem((ds) => ds.map((x) => (x.k === t.k ? { ...x, ten: e.target.value } : x)))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') themDong();
                            }}
                            slotProps={{ input: { 'aria-label': 'Họ tên học sinh mới', maxLength: 100 } }}
                            sx={oSua(kq.tenLoi.has(`moi-${i}`))}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ py: 0.5 }}>
                          <Button size="small" onClick={() => setThem((ds) => ds.filter((x) => x.k !== t.k))}>Bỏ</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 0.5, borderTop: 1, borderColor: 'divider', bgcolor: MAU.nen, minHeight: 44, gap: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                  {khoaDs ? `${hs?.length ?? 0} học sinh` : `✏️ Nháy vào họ tên để sửa · Enter ở dòng mới để thêm dòng nữa · còn ${kq.soHs} học sinh`}
                </Typography>
                {!khoaDs && <Button size="small" startIcon={<PersonAddAlt1Outlined />} onClick={themDong}>Thêm học sinh</Button>}
              </Stack>
            </Box>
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
              await suaLop(gvId, lop.id, ten.trim(), namHoc, kq);
              baoNhanh(suaDs || doiSbd ? 'Đã lưu lớp và danh sách học sinh' : 'Đã lưu lớp');
              onXong();
              onDong();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
              setDangLuu(false);
              setXacNhan(false);
            }
          }}
        >
          <Stack spacing={1}>
            {soSuaTen > 0 && <Typography>Sửa họ tên {soSuaTen} em.</Typography>}
            {kq.them.length > 0 && <Typography>Thêm {kq.them.length} em ({kq.them.map((h) => h.ma_hs).join(', ')}).</Typography>}
            {kq.xoa.length > 0 && (
              <Typography>Xoá {kq.xoa.length} em khỏi lớp. Các em này không vào được ca thi sau; bài đã làm ở ca cũ vẫn giữ trong bảng điểm.</Typography>
            )}
            {doiSbd && <Typography>Số báo danh cả lớp đổi sang dạng {sbd(tienTo, 1)}. Bảng điểm các ca cũ cũng hiện số báo danh mới.</Typography>}
            {(suaDs || doiSbd) && <Typography>In lại danh sách ở nút "Số báo danh" nếu cần phát lại cho học sinh.</Typography>}
          </Stack>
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
