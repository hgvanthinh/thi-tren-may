// Soạn đề ngay trong app, kiểu soạn văn bản: bấm vào chữ là sửa tại chỗ, đáp án chọn ngay cạnh phương án.
// Bản nháp tự giữ trên máy này; bấm "Lưu đề" (có hộp xác nhận) mới ghi lên máy chủ.
import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import { cauLoi } from '../../../core/utils/loi';
import {
  doiCho, idCauMoi, kiemDe, lamSach, luuDe, taoDeSoan, tongDiem, TEN_DE_TOI_DA,
  type CauGoc, type DeCuaToi, type NguLieuGoc, type NhomGoc, type NoiDungDe,
} from '../../../features/kho-de';
import { dangCauSoan, layDangCauSoan } from '../../../question-types/registry.soan';
import { NutNho, TruongChu } from '../../../question-types/_contract/TruongChu';
import { HopXacNhan, LOI_GV, baoNhanh } from '../chung';
import { NEN_DAU } from '../chuDe';

const so = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const khoaNhap = (deId?: string) => `ttm_nhap_de:${deId ?? 'moi'}`;
export type Nhap = { ten: string; nhom: NhomGoc[] };

/** Tách phần nguồn riêng của dạng câu ra khỏi phần chung (id, type, v, diem). */
function tachCau(c: CauGoc) {
  const { id, type, v, diem, ...nguon } = c;
  return { id, type, v, diem, nguon };
}

const kiemCau = (c: CauGoc): string | null => {
  const { type, nguon } = tachCau(c);
  return layDangCauSoan(type)?.kiem(nguon as never) ?? null;
};

function docNhap(deId?: string): (Nhap & { luc: number }) | undefined {
  try {
    const x = JSON.parse(localStorage.getItem(khoaNhap(deId)) ?? 'null');
    return x && typeof x.ten === 'string' && Array.isArray(x.nhom) ? x : undefined;
  } catch {
    return undefined;
  }
}

const TRONG: Nhap = { ten: '', nhom: [{ ngu_lieu: null, cau: [] }] };

export function SoanDe({ gvId, de, khoiDau }: { gvId: string; de?: DeCuaToi; khoiDau?: Nhap & { canhBao: string[] } }) {
  const goc = useMemo<Nhap>(() => (de ? { ten: de.ten, nhom: structuredClone(de.noiDung.nhom) } : TRONG), [de]);
  const [nhapCu] = useState(() => (khoiDau ? undefined : docNhap(de?.id)));
  const [coNhap, setCoNhap] = useState(!!nhapCu);
  const [ban, setBan] = useState<Nhap>(khoiDau ? { ten: khoiDau.ten, nhom: khoiDau.nhom } : (nhapCu ?? goc));
  const [daLuu, setDaLuu] = useState(JSON.stringify(goc));
  const [hoiLuu, setHoiLuu] = useState(false);
  const [dangLuu, setDangLuu] = useState(false);

  const thayDoi = JSON.stringify(ban) !== daLuu;
  const noiDung: NoiDungDe = { nhom: ban.nhom };
  const loi = useMemo(() => kiemDe(ban.ten, noiDung, kiemCau), [ban]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (thayDoi) localStorage.setItem(khoaNhap(de?.id), JSON.stringify({ ...ban, luc: Date.now() }));
    else localStorage.removeItem(khoaNhap(de?.id));
  }, [ban, thayDoi, de?.id]);
  useEffect(() => {
    if (!thayDoi) return;
    const chan = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', chan);
    return () => removeEventListener('beforeunload', chan);
  }, [thayDoi]);

  const suaNhom = (i: number, f: (n: NhomGoc) => NhomGoc) => setBan((b) => ({ ...b, nhom: b.nhom.map((n, k) => (k === i ? f(n) : n)) }));
  const suaCau = (i: number, k: number, f: (c: CauGoc) => CauGoc) => suaNhom(i, (n) => ({ ...n, cau: n.cau.map((c, j) => (j === k ? f(c) : c)) }));
  const themCau = (i: number, dang: string) =>
    setBan((b) => {
      const d = layDangCauSoan(dang)!;
      const moi: CauGoc = { id: idCauMoi(b.nhom), type: d.id, v: d.version, diem: 1, ...(d.moi() as object) } as CauGoc;
      return { ...b, nhom: b.nhom.map((n, k) => (k === i ? { ...n, cau: [...n.cau, moi] } : n)) };
    });
  const nhanDoiCau = (i: number, k: number) =>
    setBan((b) => {
      const cu = b.nhom[i].cau[k];
      const moi = { ...structuredClone(cu), id: idCauMoi(b.nhom) };
      return { ...b, nhom: b.nhom.map((n, j) => (j === i ? { ...n, cau: [...n.cau.slice(0, k + 1), moi, ...n.cau.slice(k + 1)] } : n)) };
    });
  const datNguLieu = (i: number, nl: NguLieuGoc | null) => suaNhom(i, (n) => ({ ...n, ngu_lieu: nl }));

  const luu = async () => {
    setDangLuu(true);
    try {
      const sach = lamSach({ ten: ban.ten, nhom: ban.nhom });
      if (de) await luuDe(gvId, de.id, sach.ten, { nhom: sach.nhom });
      else {
        const id = await taoDeSoan(gvId, sach.ten, { nhom: sach.nhom });
        localStorage.removeItem(khoaNhap());
        baoNhanh('Đã lưu đề');
        location.hash = `#de/${id}/sua`;
        return;
      }
      setBan(sach);
      setDaLuu(JSON.stringify(sach));
      setCoNhap(false);
      baoNhanh('Đã lưu đề');
    } catch (e) {
      baoNhanh(cauLoi(e, LOI_GV));
    }
    setDangLuu(false);
    setHoiLuu(false);
  };

  const tong = tongDiem(noiDung);
  const soCau = ban.nhom.reduce((t, n) => t + n.cau.length, 0);
  let stt = 0;

  return (
    <>
      <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: 'center', flexWrap: 'wrap', position: 'sticky', top: 0, zIndex: 2, bgcolor: '#fff', py: 1 }}>
        <Button href="#de" startIcon={<ArrowBack />}>Danh sách đề</Button>
        {de && <Button href={`#de/${de.id}`}>Xem</Button>}
        <Box sx={{ flex: 1 }} />
        <Chip size="small" label={thayDoi ? 'Chưa lưu' : 'Đã lưu'} color={thayDoi ? 'warning' : 'success'} variant="outlined" />
        <Button variant="contained" disabled={!thayDoi || loi.length > 0 || dangLuu} onClick={() => setHoiLuu(true)} sx={{ background: NEN_DAU }}>
          Lưu đề
        </Button>
      </Stack>

      {khoiDau && khoiDau.canhBao.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Em đã đọc file nhưng có chỗ thầy/cô cần xem lại:
          <Box component="ul" sx={{ m: 0, pl: 3 }}>
            {khoiDau.canhBao.slice(0, 10).map((l) => <li key={l}>{l}</li>)}
            {khoiDau.canhBao.length > 10 && <li>… và {khoiDau.canhBao.length - 10} mục nữa</li>}
          </Box>
        </Alert>
      )}
      {coNhap && (
        <Alert severity="info" sx={{ mb: 2 }} action={
          <Button size="small" onClick={() => { setBan(goc); setCoNhap(false); }}>
            Bỏ bản nháp
          </Button>
        }>
          Đang mở bản nháp chưa lưu ({new Date(nhapCu?.luc ?? 0).toLocaleString('vi-VN')}).
        </Alert>
      )}
      {thayDoi && loi.length > 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Chưa lưu được vì:
          <Box component="ul" sx={{ m: 0, pl: 3 }}>
            {loi.slice(0, 6).map((l) => <li key={l}>{l}</li>)}
            {loi.length > 6 && <li>… và {loi.length - 6} lỗi nữa</li>}
          </Box>
        </Alert>
      )}

      <Box
        component="article"
        sx={{
          maxWidth: 820, mx: 'auto', p: { xs: 2, md: 4 }, bgcolor: '#fff', border: '1px solid #cfd8dc', borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,.08)',
          color: '#000', fontFamily: "'Times New Roman', Times, serif", fontSize: '1.15rem', lineHeight: 1.6,
        }}
      >
        <TruongChu value={ban.ten} onChange={(ten) => setBan({ ...ban, ten })} placeholder="Tên đề (ví dụ: Kiểm tra giữa kì I – Tiếng Anh 8)" nhan="Tên đề" style={{ textAlign: 'center', fontWeight: 700, fontSize: '1.4rem' }} />
        <Typography sx={{ textAlign: 'center', fontStyle: 'italic', fontFamily: 'inherit', fontSize: 'inherit', mb: 1 }}>
          {soCau} câu, tổng {so(tong)} điểm{ban.ten.length > TEN_DE_TOI_DA ? ' · tên đề quá dài' : ''}
        </Typography>

        {ban.nhom.map((n, i) => (
          <Box key={i} sx={{ mt: 3, pt: 1.5, borderTop: '1px dashed #b0bec5' }}>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>
              <Box sx={{ fontWeight: 700, fontStyle: 'italic', mr: 1 }}>Phần {i + 1}</Box>
              <NutNho chu="↑" nhan="Đưa phần lên" tat={i === 0} onClick={() => setBan({ ...ban, nhom: doiCho(ban.nhom, i, -1) })} />
              <NutNho chu="↓" nhan="Đưa phần xuống" tat={i === ban.nhom.length - 1} onClick={() => setBan({ ...ban, nhom: doiCho(ban.nhom, i, 1) })} />
              {!n.ngu_lieu && <NutNho chu="+ Đoạn đọc" nhan="Gắn đoạn đọc cho phần này" onClick={() => datNguLieu(i, { loai: 'passage', text: '' })} />}
              {!n.ngu_lieu && <NutNho chu="+ Bài nghe" nhan="Gắn bài nghe cho phần này" onClick={() => datNguLieu(i, { loai: 'audio', url: '' })} />}
              <NutNho chu="Xoá phần" nhan="Xoá cả phần này và các câu trong phần" tat={ban.nhom.length === 1 && n.cau.length === 0} onClick={() => setBan({ ...ban, nhom: ban.nhom.length === 1 ? [{ ngu_lieu: null, cau: [] }] : ban.nhom.filter((_, k) => k !== i) })} />
            </Stack>

            {n.ngu_lieu?.loai === 'passage' && (
              <Box sx={{ mb: 1, pl: 1, borderLeft: '3px solid #90caf9' }}>
                <TruongChu value={n.ngu_lieu.text ?? ''} onChange={(text) => datNguLieu(i, { loai: 'passage', text })} placeholder="Dán hoặc gõ đoạn đọc vào đây" nhan="Đoạn đọc" style={{ textAlign: 'justify' }} />
                <NutNho chu="Bỏ đoạn đọc" nhan="Bỏ đoạn đọc khỏi phần này" onClick={() => datNguLieu(i, null)} />
              </Box>
            )}
            {n.ngu_lieu?.loai === 'audio' && (
              <Box sx={{ mb: 1, pl: 1, borderLeft: '3px solid #ffb74d' }}>
                <Box sx={{ fontWeight: 700 }}>Bài nghe</Box>
                <TruongChu value={n.ngu_lieu.url ?? ''} onChange={(url) => datNguLieu(i, { ...n.ngu_lieu!, url })} placeholder="Link file nghe (https://… .mp3)" nhan="Link bài nghe" />
                <TruongChu value={n.ngu_lieu.ban_ghi ?? ''} onChange={(ban_ghi) => datNguLieu(i, { ...n.ngu_lieu!, ban_ghi })} placeholder="Lời thoại (không bắt buộc, học sinh không thấy)" nhan="Lời thoại" style={{ fontStyle: 'italic' }} />
                <NutNho chu="Bỏ bài nghe" nhan="Bỏ bài nghe khỏi phần này" onClick={() => datNguLieu(i, null)} />
              </Box>
            )}

            {n.cau.map((c, k) => {
              stt++;
              const { type, nguon } = tachCau(c);
              const dang = layDangCauSoan(type);
              const l = kiemCau(c);
              return (
                <Box key={c.id} sx={{ mt: 1.5, pl: 1, borderLeft: `3px solid ${l ? '#ef5350' : 'transparent'}`, '&:hover .thao-tac, &:focus-within .thao-tac': { opacity: 1 } }}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                    <b>Câu {stt}</b>
                    <span>(</span>
                    <input
                      type="number"
                      min={0.25}
                      max={100}
                      step={0.25}
                      value={c.diem}
                      aria-label={`Điểm câu ${stt}`}
                      onChange={(e) => suaCau(i, k, (x) => ({ ...x, diem: Number(e.target.value) }))}
                      style={{ width: '4.2em', font: 'inherit', border: '1px solid #cfd8dc', borderRadius: 4, textAlign: 'center' }}
                    />
                    <span>điểm)</span>
                    <Box sx={{ color: '#78909c', fontSize: '0.85rem', fontFamily: 'system-ui, sans-serif' }}>{dang?.ten ?? c.type}</Box>
                    <Box className="thao-tac" sx={{ ml: 'auto', display: 'flex', gap: 0.5, opacity: { xs: 1, md: 0.35 } }}>
                      <NutNho chu="↑" nhan={`Đưa câu ${stt} lên`} tat={k === 0} onClick={() => suaNhom(i, (x) => ({ ...x, cau: doiCho(x.cau, k, -1) }))} />
                      <NutNho chu="↓" nhan={`Đưa câu ${stt} xuống`} tat={k === n.cau.length - 1} onClick={() => suaNhom(i, (x) => ({ ...x, cau: doiCho(x.cau, k, 1) }))} />
                      <NutNho chu="Nhân đôi" nhan={`Nhân đôi câu ${stt}`} onClick={() => nhanDoiCau(i, k)} />
                      <NutNho chu="Xoá" nhan={`Xoá câu ${stt}`} onClick={() => suaNhom(i, (x) => ({ ...x, cau: x.cau.filter((_, j) => j !== k) }))} />
                    </Box>
                  </Stack>
                  {dang ? (
                    <dang.Soan cau={nguon} onChange={(moi: object) => suaCau(i, k, (x) => ({ id: x.id, type: x.type, v: x.v, diem: x.diem, ...moi }) as CauGoc)} />
                  ) : (
                    <Box sx={{ pl: 4, fontStyle: 'italic' }}>(Dạng câu “{c.type}” chưa sửa được trong app; đề giữ nguyên câu này.)</Box>
                  )}
                  {l && <Box sx={{ color: '#d32f2f', fontSize: '0.9rem', fontFamily: 'system-ui, sans-serif', pl: 1 }}>⚠ {l}</Box>}
                </Box>
              );
            })}

            <Stack direction="row" spacing={0.5} sx={{ mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
              {dangCauSoan.map((d) => (
                <NutNho key={d.id} chu={`+ ${d.ten}`} nhan={`Thêm câu ${d.ten} vào phần ${i + 1}`} onClick={() => themCau(i, d.id)} />
              ))}
            </Stack>
          </Box>
        ))}

        <Box sx={{ mt: 3, textAlign: 'center' }}>
          <Button variant="outlined" onClick={() => setBan({ ...ban, nhom: [...ban.nhom, { ngu_lieu: null, cau: [] }] })}>+ Thêm phần mới</Button>
        </Box>
      </Box>

      {hoiLuu && (
        <HopXacNhan tieuDe={de ? 'Lưu thay đổi của đề?' : 'Lưu đề mới?'} nutDongY="Lưu đề" dangLam={dangLuu} onHuy={() => setHoiLuu(false)} onDongY={luu}>
          <Typography>
            Đề “{ban.ten.trim()}” có {soCau} câu, tổng {so(tong)} điểm. {de ? 'Các ca đã thi bằng đề này vẫn giữ nguyên đề và điểm; ca mở sau sẽ dùng bản mới.' : ''}
          </Typography>
        </HopXacNhan>
      )}
    </>
  );
}
