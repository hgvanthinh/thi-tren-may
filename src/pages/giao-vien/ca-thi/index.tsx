// Ca thi phía giáo viên, theo cách vận hành của Chấm bài trên giấy (GVĐM):
// - HopBatDau: bấm "Bắt đầu" trên thẻ lớp → chọn đề + cài đặt → hàm moCa đóng băng đề ở máy chủ → vào thẳng màn theo dõi.
// - DanhSachCa: các ca gần đây, mỗi dòng có nút Theo dõi / Xem điểm; ca đang mở có thêm nút Kết thúc ca.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import InputAdornment from '@mui/material/InputAdornment';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import Assessment from '@mui/icons-material/Assessment';
import DesktopWindowsOutlined from '@mui/icons-material/DesktopWindowsOutlined';
import StopCircleOutlined from '@mui/icons-material/StopCircleOutlined';
import { AN_HAN_NOP_PHUT } from '../../../core/constants/hangSo';
import { cauLoi } from '../../../core/utils/loi';
import { DANG_NGOAI_MAY, choPhepHienDiem, deCoNghe } from '../../../core/utils/tinhChatDe';
import { dsDe, type DeCuaToi } from '../../../features/kho-de';
import type { Lop } from '../../../features/lop-hoc';
import { dsCa, giaiDoanCa, ketThucCa, moCa, type CaThi, type GiaiDoanCa } from '../../../features/ca-thi';
import { DauTrang, HopXacNhan, LOI_GV, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU } from '../chuDe';

/** Nhớ trên máy này: đề và cài đặt dùng lần trước (giáo viên hay thi lại cùng kiểu cho nhiều lớp). */
const NHO_DE = 'ttm_de_gan_nhat';
const NHO_CAI_DAT = 'ttm_cai_dat_ca';
const CAI_DAT_DAU = { phut: 45, vaoMuon: 10, khoaSau: 3, soLanNghe: 2, choXemDiem: false };
type CaiDat = typeof CAI_DAT_DAU;
/** Số phút đầu ca mà học sinh vào muộn vẫn được đủ giờ (giờ tính riêng từ lúc em vào). */
const VAO_MUON_NHANH = [0, 5, 10, 15];

/** Nhãn ca trong danh sách. Hết giờ mà chưa kết thúc: máy chủ tự kết thúc trong ít phút, giáo viên bấm luôn cũng được. */
const CHIP_CA: Record<GiaiDoanCa, { mau: 'success' | 'warning' | 'default'; nhan: string }> = {
  dang_thi: { mau: 'success', nhan: 'Đang mở' },
  an_han: { mau: 'warning', nhan: 'Hết giờ' },
  cho_ket_thuc: { mau: 'warning', nhan: 'Hết giờ' },
  ket_thuc: { mau: 'default', nhan: 'Đã kết thúc' },
};

function docCaiDat(): CaiDat {
  try {
    const c = { ...CAI_DAT_DAU, ...JSON.parse(localStorage.getItem(NHO_CAI_DAT) ?? '{}') } as CaiDat;
    return [3, 5, 0].includes(c.khoaSau) && c.phut >= 5 && c.phut <= 240 && c.soLanNghe >= 0 && c.soLanNghe <= 5 && VAO_MUON_NHANH.includes(c.vaoMuon) ? c : CAI_DAT_DAU;
  } catch {
    return CAI_DAT_DAU;
  }
}

const cauCua = (d: DeCuaToi) => d.noiDung.nhom.reduce((t, n) => t + n.cau.length, 0);

/** Thời lượng hay dùng (một tiết, hai tiết…): bấm một lần thay vì gõ. */
const PHUT_NHANH = [15, 45, 60, 90];

function NhanCaiDat({ children, mb = 0.75 }: { children: ReactNode; mb?: number }) {
  return <Typography variant="body2" sx={{ fontWeight: 600, mb }}>{children}</Typography>;
}

/** Ô số gọn (không chiếm cả hàng), đơn vị ghi ngay trong ô. */
function OSo(p: { value: number; donVi: string; nhan: string; min: number; max: number; loi?: boolean; onDoi(n: number): void }) {
  return (
    <TextField
      type="number"
      value={p.value}
      error={p.loi}
      fullWidth={false}
      onChange={(e) => p.onDoi(Number(e.target.value))}
      sx={{ width: 112, bgcolor: '#fff' }}
      slotProps={{
        htmlInput: { min: p.min, max: p.max, 'aria-label': p.nhan },
        input: { endAdornment: <InputAdornment position="end">{p.donVi}</InputAdornment> },
      }}
    />
  );
}

/** Hộp "Bắt đầu thi" cho một lớp. Hộp này cũng là bước xác nhận: nói rõ đề sẽ bị đóng băng và giờ tính từ lúc bấm. */
export function HopBatDau({ gvId, lop, onDong }: { gvId: string; lop: Lop; onDong(): void }) {
  const [de, setDe] = useState<DeCuaToi[]>();
  const [loi, setLoi] = useState('');
  const [deId, setDeId] = useState('');
  const [cd, setCd] = useState(docCaiDat);
  const [dangMo, setDangMo] = useState(false);
  const [loiMo, setLoiMo] = useState('');

  useEffect(() => {
    dsDe(gvId).then(
      (d) => {
        setDe(d);
        const nho = localStorage.getItem(NHO_DE);
        setDeId(d.length === 1 ? d[0].id : d.some((x) => x.id === nho) ? nho! : '');
      },
      (e) => setLoi(cauLoi(e, LOI_GV)),
    );
  }, [gvId]);

  const phutHopLe = cd.phut >= 5 && cd.phut <= 240;
  const deChon = de?.find((d) => d.id === deId);
  const coNghe = !deChon || deCoNghe(deChon.noiDung.nhom);
  const hienDiemDuoc = !deChon || choPhepHienDiem(deChon.noiDung.nhom.flatMap((n) => n.cau.map((c) => c.type)));
  const ngoaiMay = (deChon?.noiDung.nhom ?? []).flatMap((n) => n.cau).filter((c) => DANG_NGOAI_MAY.includes(c.type));
  const khongCauMay = !!deChon && deChon.noiDung.nhom.every((n) => n.cau.every((c) => DANG_NGOAI_MAY.includes(c.type)));

  const batDau = async () => {
    setDangMo(true);
    setLoiMo('');
    try {
      const r = await moCa({ deId, lopId: lop.id, thoiLuongPhut: cd.phut, vaoMuonPhut: cd.vaoMuon, khoaSau: cd.khoaSau, soLanNghe: coNghe ? cd.soLanNghe : 0, choXemDiem: cd.choXemDiem && hienDiemDuoc });
      localStorage.setItem(NHO_DE, deId);
      localStorage.setItem(NHO_CAI_DAT, JSON.stringify(cd));
      baoNhanh(`Đã mở ca · mã phòng ${r.maPhong}`);
      window.location.assign('#theo-doi/' + r.caId);
    } catch (e) {
      setLoiMo(cauLoi(e, LOI_GV));
      setDangMo(false);
    }
  };

  return (
    <Dialog open onClose={dangMo ? undefined : onDong} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>
        Bắt đầu thi · Lớp {lop.ten} ({lop.soHs} em)
      </DialogTitle>
      <DialogContent dividers>
        {/* Màn rộng: trái chọn đề, phải cài đặt; màn hẹp: xếp chồng. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 380px' }, gap: 3, alignItems: 'start' }}>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Chọn đề</Typography>
              <Button size="small" href="#de" onClick={onDong}>Thêm/Sửa đề</Button>
            </Stack>
            <TrangThaiTai dangTai={!de && !loi} loi={loi}>
              {de?.length === 0 ? (
                <Alert severity="warning" action={<Button size="small" href="#de" onClick={onDong}>Tạo ngay</Button>}>
                  Chưa có đề nào.
                </Alert>
              ) : (
                <RadioGroup value={deId} onChange={(e) => setDeId(e.target.value)}>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))' }, gap: 1, maxHeight: { md: '55vh' }, overflowY: 'auto', p: 0.25 }}>
                    {de?.map((d) => (
                      <FormControlLabel
                        key={d.id}
                        value={d.id}
                        control={<Radio size="small" />}
                        sx={{
                          mr: 0,
                          ml: 0,
                          minWidth: 0,
                          border: '1px solid',
                          borderColor: deId === d.id ? MAU.chinh : 'divider',
                          bgcolor: deId === d.id ? 'rgba(102,126,234,0.08)' : 'transparent',
                          borderRadius: 2,
                          pr: 1,
                        }}
                        label={
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                            <Typography variant="body2" title={d.ten} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, fontWeight: deId === d.id ? 700 : 400 }}>
                              {d.ten}
                            </Typography>
                            <Chip size="small" label={`${cauCua(d)} câu`} sx={{ fontSize: '0.7rem', height: 18, flexShrink: 0 }} />
                          </Stack>
                        }
                      />
                    ))}
                  </Box>
                </RadioGroup>
              )}
            </TrangThaiTai>
          </Box>

          <Stack spacing={2} sx={{ p: 2, borderRadius: 2, bgcolor: MAU.nen, border: '1px solid', borderColor: 'divider' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Cài đặt ca thi</Typography>
            <Box>
              <NhanCaiDat>Thời gian làm bài</NhanCaiDat>
              <Stack direction="row" useFlexGap sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  color="primary"
                  value={PHUT_NHANH.includes(cd.phut) ? cd.phut : null}
                  onChange={(_, v) => v !== null && setCd({ ...cd, phut: v })}
                  aria-label="Chọn nhanh thời gian"
                  sx={{ bgcolor: '#fff' }}
                >
                  {PHUT_NHANH.map((p) => <ToggleButton key={p} value={p} sx={{ px: 1.5 }}>{p}</ToggleButton>)}
                </ToggleButtonGroup>
                <OSo value={cd.phut} donVi="phút" nhan="Thời gian (phút)" min={5} max={240} loi={!phutHopLe} onDoi={(n) => setCd({ ...cd, phut: n })} />
              </Stack>
              {!phutHopLe && <Typography variant="caption" color="error">Từ 5 đến 240 phút</Typography>}
            </Box>
            <Box>
              <NhanCaiDat>Cho vào muộn tối đa</NhanCaiDat>
              <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={cd.vaoMuon} onChange={(_, v) => v !== null && setCd({ ...cd, vaoMuon: v })} sx={{ bgcolor: '#fff' }}>
                {VAO_MUON_NHANH.map((p) => <ToggleButton key={p} value={p}>{p ? `${p} phút` : 'Không'}</ToggleButton>)}
              </ToggleButtonGroup>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, lineHeight: 1.45 }}>
                {cd.vaoMuon
                  ? `Giờ tính riêng từ lúc mỗi em vào. Em vào trong ${cd.vaoMuon} phút đầu vẫn đủ ${cd.phut} phút; vào muộn hơn thì làm đến hết ca. Ca dài tối đa ${cd.phut + cd.vaoMuon} phút.`
                  : `Cả lớp chung giờ: hết ${cd.phut} phút kể từ lúc bấm Bắt đầu thi là hết giờ, em vào muộn có ít thời gian hơn.`}
              </Typography>
            </Box>
            {coNghe && (
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <NhanCaiDat mb={0}>Số lần được nghe</NhanCaiDat>
                <OSo value={cd.soLanNghe} donVi="lần" nhan="Số lần được nghe" min={0} max={5} onDoi={(n) => setCd({ ...cd, soLanNghe: Math.max(0, Math.min(5, n)) })} />
              </Stack>
            )}
            <Box>
              <NhanCaiDat>Học sinh rời màn hình</NhanCaiDat>
              <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={cd.khoaSau} onChange={(_, v) => v !== null && setCd({ ...cd, khoaSau: v })} sx={{ bgcolor: '#fff' }}>
                <ToggleButton value={3}>Khoá sau 3 lần</ToggleButton>
                <ToggleButton value={5}>Khoá sau 5 lần</ToggleButton>
                <ToggleButton value={0}>Chỉ cảnh báo</ToggleButton>
              </ToggleButtonGroup>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75, lineHeight: 1.45 }}>
                {cd.khoaSau
                  ? `Mỗi lần rời màn hình (đổi tab, đổi cửa sổ, thoát toàn màn hình) được ghi lại, thầy cô thấy ngay. Rời ${cd.khoaSau} lần thì bài bị khoá cho đến khi thầy cô mở khoá; bài đã làm vẫn giữ.`
                  : 'Mỗi lần rời màn hình được ghi lại, thầy cô thấy số lần; học sinh nhận cảnh báo nhưng bài không bị khoá.'}
              </Typography>
            </Box>
            <Box>
              <FormControlLabel
                sx={{ m: 0 }}
                control={<Switch checked={cd.choXemDiem && hienDiemDuoc} disabled={!hienDiemDuoc} onChange={(e) => setCd({ ...cd, choXemDiem: e.target.checked })} />}
                label="Cho học sinh xem điểm sau khi nộp"
              />
              {!hienDiemDuoc && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.45 }}>
                  Chỉ dùng được với đề toàn trắc nghiệm và đúng/sai. Đề có câu trả lời ngắn thì điểm có thể đổi sau khi thầy cô thêm cách viết chấp nhận.
                </Typography>
              )}
            </Box>
          </Stack>
        </Box>
        {khongCauMay ? (
          <Alert severity="error" sx={{ mt: 2 }}>Đề này chỉ có câu tự luận/thực hành, không có câu nào làm trên máy. Chọn đề khác.</Alert>
        ) : ngoaiMay.length > 0 && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            Đề có {ngoaiMay.length} câu tự luận/thực hành ({String(ngoaiMay.reduce((t, c) => t + c.diem, 0)).replace('.', ',')} điểm). Học sinh thấy các câu này ở cuối bài, kèm ghi chú
            làm trên giấy hoặc trên máy tính. Máy chỉ chấm phần làm trên máy; phần này thầy cô chấm tay rồi cộng.
          </Alert>
        )}
        <Alert severity="info" sx={{ mt: 2 }}>
          Bấm <b>Bắt đầu thi</b>: đề được đóng băng (sửa đề gốc sau đó không đổi đề của ca này), {cd.vaoMuon ? `mỗi em có ${cd.phut} phút tính từ lúc em vào (vào trong ${cd.vaoMuon} phút đầu).` : `giờ làm bài tính từ lúc bấm (${cd.phut} phút).`}
          Màn theo dõi sẽ hiện mã phòng để học sinh vào thi.
        </Alert>
        {loiMo && <Alert severity="error" sx={{ mt: 2 }}>{loiMo}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onDong} disabled={dangMo}>Huỷ</Button>
        <Button
          variant="contained"
          size="large"
          disabled={!deId || !phutHopLe || dangMo || khongCauMay}
          onClick={batDau}
          sx={{ background: NEN_DAU, fontWeight: 700, px: 3 }}
        >
          {dangMo ? 'Đang mở ca…' : 'Bắt đầu thi'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Tên ca do máy chủ ghép "Tên đề · Tên lớp": tách để tô hai màu như danh sách kết quả của GVĐM. */
function tachTen(ten: string): [string, string] {
  const i = ten.lastIndexOf(' · ');
  return i < 0 ? [ten, ''] : [ten.slice(0, i), ten.slice(i + 3)];
}

/** Danh sách ca gần đây (như "Lịch sử kết quả" của GVĐM): bấm dòng để xem điểm. */
export function DanhSachCa({ gvId }: { gvId: string }) {
  const [ca, setCa] = useState<CaThi[]>();
  const [loi, setLoi] = useState('');
  const [ketThuc, setKetThuc] = useState<CaThi>();
  const [dangKetThuc, setDangKetThuc] = useState(false);
  const tai =useCallback(() => dsCa(gvId).then(setCa, (e) => setLoi(cauLoi(e, LOI_GV))), [gvId]);
  useEffect(() => {
    tai();
  }, [tai]);

  return (
    <>
      <DauTrang tieuDe="Ca thi và kết quả" phu="Ca đang mở có nút Theo dõi phòng thi và Kết thúc ca. Bấm một dòng để xem điểm." />
      <TrangThaiTai dangTai={!ca && !loi} loi={loi}>
        {ca?.length === 0 ? (
          <TrongRong
            bieuTuong="📊"
            tieuDe="Chưa có ca thi nào"
            moTa='Vào Lớp học, bấm "Bắt đầu" trên thẻ lớp để mở ca đầu tiên.'
            nut={<Button variant="contained" href="#lop" sx={{ background: NEN_DAU }}>Đến Lớp học</Button>}
          />
        ) : (
          <Stack spacing={1.25}>
            {ca?.map((c) => {
              const [tenDe, tenLop] = tachTen(c.ten);
              const giaiDoan = giaiDoanCa(c);
              const mo = giaiDoan !== 'ket_thuc';
              return (
                <Box
                  key={c.id}
                  onClick={() => (location.hash = '#ket-qua/' + c.id)}
                  sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: { sm: 'center' },
                    justifyContent: 'space-between',
                    gap: 1.5,
                    p: '0.85rem 1.1rem',
                    bgcolor: '#fff',
                    borderRadius: '10px',
                    border: '1px solid rgba(0,0,0,0.08)',
                    cursor: 'pointer',
                    transition: 'background .15s, border-color .15s',
                    '&:hover': { bgcolor: '#f7f8fc', borderColor: 'rgba(102,126,234,0.35)' },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>
                      <Box component="span" sx={{ color: '#4caf50' }}>{tenDe}</Box>
                      {tenLop && <> — <Box component="span" sx={{ color: '#42a5f5' }}>{tenLop}</Box></>}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(c.batDau).toLocaleString('vi-VN')} · Mã phòng {c.maPhong} · {c.soCau} câu
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <Chip size="small" color={CHIP_CA[giaiDoan].mau} label={CHIP_CA[giaiDoan].nhan} />
                    {mo && (
                      <Button size="small" variant="contained" startIcon={<DesktopWindowsOutlined />} href={'#theo-doi/' + c.id} sx={{ background: NEN_DAU }}>
                        Theo dõi
                      </Button>
                    )}
                    <Button size="small" variant="outlined" startIcon={<Assessment />} href={'#ket-qua/' + c.id}>Xem điểm</Button>
                    {mo && (
                      <Button size="small" variant="contained" color="error" startIcon={<StopCircleOutlined />} onClick={() => setKetThuc(c)}>
                        Kết thúc ca
                      </Button>
                    )}
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        )}
      </TrangThaiTai>
      {ketThuc && (
        <HopXacNhan
          tieuDe={`Kết thúc ca ${ketThuc.ten}?`}
          nutDongY="Kết thúc ca"
          nguyHiem
          dangLam={dangKetThuc}
          onHuy={() => setKetThuc(undefined)}
          onDongY={async () => {
            setDangKetThuc(true);
            try {
              baoNhanh(`Đã kết thúc ca, chốt ${(await ketThucCa(ketThuc.id)).soBai} bài đang làm`);
              tai();
            } catch (e) {
              baoNhanh(cauLoi(e, LOI_GV));
            }
            setDangKetThuc(false);
            setKetThuc(undefined);
          }}
        >
          <Typography>
            Bài đang làm được chốt bằng lần lưu gần nhất. Máy chưa gửi được sẽ hiện "Chờ máy gửi bài" và còn {AN_HAN_NOP_PHUT} phút để gửi.
          </Typography>
        </HopXacNhan>
      )}
    </>
  );
}
