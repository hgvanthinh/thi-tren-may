// Ca thi phía giáo viên, theo cách vận hành của Chấm bài trên giấy (GVĐM):
// - HopBatDau: bấm "Bắt đầu" trên thẻ lớp → chọn đề + cài đặt → hàm moCa đóng băng đề ở máy chủ → vào thẳng màn theo dõi.
// - DanhSachCa: các ca gần đây, mỗi dòng có nút Theo dõi / Xem điểm; ca đang mở có thêm nút Kết thúc ca.
import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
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
import { dsCa, ketThucCa, moCa, type CaThi } from '../../../features/ca-thi';
import { DauTrang, HopXacNhan, LOI_GV, TrangThaiTai, TrongRong, baoNhanh } from '../chung';
import { MAU, NEN_DAU } from '../chuDe';

/** Nhớ trên máy này: đề và cài đặt dùng lần trước (giáo viên hay thi lại cùng kiểu cho nhiều lớp). */
const NHO_DE = 'ttm_de_gan_nhat';
const NHO_CAI_DAT = 'ttm_cai_dat_ca';
const CAI_DAT_DAU = { phut: 45, khoaSau: 3, soLanNghe: 2, choXemDiem: false };
type CaiDat = typeof CAI_DAT_DAU;

function docCaiDat(): CaiDat {
  try {
    const c = { ...CAI_DAT_DAU, ...JSON.parse(localStorage.getItem(NHO_CAI_DAT) ?? '{}') } as CaiDat;
    return [3, 5, 0].includes(c.khoaSau) && c.phut >= 5 && c.phut <= 240 && c.soLanNghe >= 0 && c.soLanNghe <= 5 ? c : CAI_DAT_DAU;
  } catch {
    return CAI_DAT_DAU;
  }
}

const cauCua = (d: DeCuaToi) => d.noiDung.nhom.reduce((t, n) => t + n.cau.length, 0);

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
      const r = await moCa({ deId, lopId: lop.id, thoiLuongPhut: cd.phut, khoaSau: cd.khoaSau, soLanNghe: coNghe ? cd.soLanNghe : 0, choXemDiem: cd.choXemDiem && hienDiemDuoc });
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
    <Dialog open onClose={dangMo ? undefined : onDong} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, color: MAU.chinh }}>
        Bắt đầu thi · Lớp {lop.ten} ({lop.soHs} em)
      </DialogTitle>
      <DialogContent dividers>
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
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0,1fr))', md: 'repeat(3, minmax(0,1fr))' }, gap: 1 }}>
                {de?.map((d) => (
                  <FormControlLabel
                    key={d.id}
                    value={d.id}
                    control={<Radio size="small" />}
                    sx={{ mr: 0, minWidth: 0, border: '1px solid', borderColor: deId === d.id ? MAU.chinh : 'divider', borderRadius: 2, pr: 1 }}
                    label={
                      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <Typography variant="body2" title={d.ten} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{d.ten}</Typography>
                        <Chip size="small" label={`${cauCua(d)} câu`} sx={{ fontSize: '0.7rem', height: 18, flexShrink: 0 }} />
                      </Stack>
                    }
                  />
                ))}
              </Box>
            </RadioGroup>
          )}
        </TrangThaiTai>

        <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 3, mb: 1.5 }}>Cài đặt ca thi</Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            type="number"
            label="Thời gian (phút)"
            value={cd.phut}
            error={!phutHopLe}
            helperText={!phutHopLe ? 'Từ 5 đến 240 phút' : ' '}
            onChange={(e) => setCd({ ...cd, phut: Number(e.target.value) })}
            slotProps={{ htmlInput: { min: 5, max: 240 } }}
          />
          {coNghe && (
            <TextField
              type="number"
              label="Số lần được nghe"
              value={cd.soLanNghe}
              helperText=" "
              onChange={(e) => setCd({ ...cd, soLanNghe: Math.max(0, Math.min(5, Number(e.target.value))) })}
              slotProps={{ htmlInput: { min: 0, max: 5 } }}
            />
          )}
        </Stack>
        <FormLabel component="legend" sx={{ mb: 1 }}>Học sinh rời màn hình</FormLabel>
        <ToggleButtonGroup exclusive size="small" color="primary" value={cd.khoaSau} onChange={(_, v) => v !== null && setCd({ ...cd, khoaSau: v })} sx={{ flexWrap: 'wrap' }}>
          <ToggleButton value={3}>Khoá sau 3 lần</ToggleButton>
          <ToggleButton value={5}>Khoá sau 5 lần</ToggleButton>
          <ToggleButton value={0}>Chỉ cảnh báo</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {cd.khoaSau
            ? `Mỗi lần rời màn hình (đổi tab, đổi cửa sổ, thoát toàn màn hình) được ghi lại và thầy cô thấy ngay. Rời ${cd.khoaSau} lần thì bài bị khoá: học sinh không làm tiếp được cho đến khi thầy cô mở khoá. Bài đã làm vẫn giữ nguyên.`
            : 'Mỗi lần rời màn hình được ghi lại và thầy cô thấy số lần; học sinh nhận cảnh báo nhưng bài không bị khoá.'}
        </Typography>
        <Box>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={<Switch checked={cd.choXemDiem && hienDiemDuoc} disabled={!hienDiemDuoc} onChange={(e) => setCd({ ...cd, choXemDiem: e.target.checked })} />}
            label="Cho học sinh xem điểm sau khi nộp"
          />
          {!hienDiemDuoc && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 1 }}>
              Chỉ dùng được với đề toàn trắc nghiệm và đúng/sai. Đề có câu trả lời ngắn thì điểm có thể đổi sau khi thầy cô thêm cách viết chấp nhận.
            </Typography>
          )}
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
          Bấm <b>Bắt đầu thi</b>: đề được đóng băng (sửa đề gốc sau đó không đổi đề của ca này), giờ làm bài tính từ lúc bấm ({cd.phut} phút).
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
              const mo = c.trangThai === 'mo';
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
                    <Chip size="small" color={mo ? 'success' : 'default'} label={mo ? 'Đang mở' : 'Đã kết thúc'} />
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
