// Soạn đề ngay trong app, kiểu soạn văn bản: bấm vào chữ là sửa tại chỗ, đáp án chọn ngay cạnh phương án.
// Bản nháp tự giữ trên máy này; bấm "Lưu đề" (có hộp xác nhận) mới ghi lên máy chủ.
import { useEffect, useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ArrowBack from '@mui/icons-material/ArrowBack';
import KeyboardArrowUp from '@mui/icons-material/KeyboardArrowUp';
import { LoiApp, cauLoi } from '../../../core/utils/loi';
import {
  catAnh, donAnhTam, maAnhTam, napAnhTam, taiAnhTamLen, themAnhTam, xemAnhTam, type VungCat,
  doiCho, idCauMoi, kiemDe, lamSach, luuDe, soLaMa, taoDeSoan, tongDiem, TEN_DE_TOI_DA, TIEU_DE_TRONG,
  type CauGoc, type DeCuaToi, type NguLieuGoc, type NhomGoc, type NoiDungDe, type TieuDeDe,
} from '../../../features/kho-de';
import { dangCauSoan, layDangCauSoan } from '../../../question-types/registry.soan';
import { NutNho, SuaAnhCtx, TruongChu } from '../../../question-types/_contract/TruongChu';
import { AnhTamCtx } from '../../../core/utils/ChuCongThuc';
import { CatAnh } from './CatAnh';
import { HopXacNhan, LOI_GV, baoNhanh } from '../chung';
import { CAO_DAU, NEN_DAU } from '../chuDe';
import { DongDeBai, TO_GIAY, TieuDe, diemPhan, soDiem as so, tenPhanMacDinh } from '../Giay';

const khoaNhap = (deId?: string) => `ttm_nhap_de:${deId ?? 'moi'}`;
const cauBao = (e: unknown) => (e instanceof Error && !(e instanceof LoiApp) ? e.message : cauLoi(e, LOI_GV));

/** Dọn kho hình tạm trên máy: giữ hình của mọi bản nháp đề (mọi tab) và của `them`. */
function donHinhTam(them?: unknown) {
  const giu = new Set(maAnhTam(them));
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith('ttm_nhap_de:')) maAnhTam(localStorage.getItem(k)).forEach((x) => giu.add(x));
  }
  void donAnhTam(giu);
}
export type Nhap = { ten: string; tieuDe: TieuDeDe; nhom: NhomGoc[] };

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
    return x && typeof x.ten === 'string' && Array.isArray(x.nhom) ? { ...x, tieuDe: { ...TIEU_DE_TRONG, ...x.tieuDe } } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * `truong`: tên trường ở đề gần nhất, điền sẵn cho đề mới.
 * `onDaLuu`: tải lại danh sách đề của trang cha (đề mới phải có trong danh sách trước khi mở trang sửa của nó).
 */
export function SoanDe({ gvId, de, truong = '', khoiDau, onDaLuu }: { gvId: string; de?: DeCuaToi; truong?: string; khoiDau?: Nhap & { canhBao: string[] }; onDaLuu?(): Promise<unknown> }) {
  const goc = useMemo<Nhap>(
    () =>
      de
        ? { ten: de.ten, tieuDe: { ...TIEU_DE_TRONG, ...de.noiDung.tieuDe }, nhom: structuredClone(de.noiDung.nhom) }
        : { ten: '', tieuDe: { ...TIEU_DE_TRONG, truong }, nhom: [{ ngu_lieu: null, cau: [] }] },
    [de, truong],
  );
  const [nhapCu] = useState(() => (khoiDau ? undefined : docNhap(de?.id)));
  const [coNhap, setCoNhap] = useState(!!nhapCu);
  const [ban, setBan] = useState<Nhap>(khoiDau ? { ten: khoiDau.ten, tieuDe: khoiDau.tieuDe, nhom: khoiDau.nhom } : (nhapCu ?? goc));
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
  // Hình tạm (chưa tải lên) nằm trong kho trên máy: nạp để vẽ; lúc mở trang thì dọn hình không bản nháp nào dùng.
  const [, setVeLai] = useState(0);
  useEffect(() => {
    void napAnhTam(maAnhTam(ban)).then((co) => co && setVeLai((x) => x + 1));
  }, [ban]);
  useEffect(() => donHinhTam(ban), []); // eslint-disable-line react-hooks/exhaustive-deps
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

  // Hình dán (Ctrl+V), chọn từ máy, cắt: chỉ cất trên máy này; bấm Lưu đề mới tải lên máy chủ.
  const [catDang, setCatDang] = useState<{ src: string; xong(v: VungCat | null): void }>();
  const suaAnh = useMemo(
    () => ({
      them: async (f: Blob) => {
        try {
          return await themAnhTam(f);
        } catch (e) {
          baoNhanh(cauBao(e));
          return null;
        }
      },
      cat: (the: string) =>
        new Promise<string | null>((xong) => {
          const src = /src="([^"]+)"/.exec(the)?.[1] ?? '';
          setCatDang({
            src: src.startsWith('tam:') ? (xemAnhTam(src) ?? '') : src,
            xong: (v) => {
              setCatDang(undefined);
              if (!v) return xong(null);
              catAnh(the, v).then(xong, (e) => {
                baoNhanh(cauBao(e));
                xong(null);
              });
            },
          });
        }),
    }),
    [],
  );
  const chonAnh = (i: number, k: number) => {
    const o = document.createElement('input');
    o.type = 'file';
    o.accept = 'image/png,image/jpeg,image/gif,image/webp';
    o.onchange = async () => {
      const f = o.files?.[0];
      const the = f && (await suaAnh.them(f));
      if (the) suaCau(i, k, (x) => ({ ...x, de: `${x.de}\n${the}`.trim() }));
    };
    o.click();
  };

  const luu = async () => {
    setDangLuu(true);
    try {
      // Hình còn trong đề mới tải lên lúc này; giữ bản đã tải để lưu lỗi rồi bấm lại không tải lần nữa.
      let banLen = ban;
      if (maAnhTam(ban).length) {
        banLen = await taiAnhTamLen(gvId, ban, (i, n) => baoNhanh(`Đang tải hình ${i}/${n} lên…`));
        setBan(banLen);
      }
      const sach = lamSach({ ten: banLen.ten, tieuDe: banLen.tieuDe, nhom: banLen.nhom });
      const nd: NoiDungDe = { tieuDe: sach.tieuDe, nhom: sach.nhom };
      if (de) await luuDe(gvId, de.id, sach.ten, nd);
      else {
        const id = await taoDeSoan(gvId, sach.ten, nd);
        await onDaLuu?.();
        localStorage.removeItem(khoaNhap());
        donHinhTam();
        baoNhanh('Đã lưu đề');
        location.hash = `#de/${id}/sua`;
        return;
      }
      await onDaLuu?.();
      setBan(sach);
      setDaLuu(JSON.stringify(sach));
      setCoNhap(false);
      baoNhanh('Đã lưu đề');
    } catch (e) {
      baoNhanh(cauBao(e));
    }
    setDangLuu(false);
    setHoiLuu(false);
  };

  const tong = tongDiem(noiDung);
  const soCau = ban.nhom.reduce((t, n) => t + n.cau.length, 0);
  let stt = 0;

  return (
    <>
      {/* Thanh dính dưới đầu trang cố định (cao CAO_DAU): cuộn tới đâu cũng thấy nút Lưu đề. */}
      <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: 'center', flexWrap: 'wrap', position: 'sticky', top: CAO_DAU, zIndex: 2, bgcolor: '#fff', py: 1, borderBottom: '1px solid #e9ecef' }}>
        <Button href="#de" startIcon={<ArrowBack />}>Danh sách đề</Button>
        {de && <Button href={`#de/${de.id}`}>Xem</Button>}
        <TextField
          label="Tên đề (hiện trong danh sách)"
          placeholder="Ví dụ: Tin học 9 – Cuối kì I"
          value={ban.ten}
          onChange={(e) => setBan({ ...ban, ten: e.target.value })}
          slotProps={{ htmlInput: { maxLength: TEN_DE_TOI_DA } }}
          sx={{ flex: 1, minWidth: 220 }}
        />
        <Typography variant="body2" color="text.secondary">{soCau} câu · {so(tong)} điểm</Typography>
        <Chip size="small" label={thayDoi ? 'Chưa lưu' : 'Đã lưu'} color={thayDoi ? 'warning' : 'success'} variant="outlined" />
        <Button variant="contained" disabled={!thayDoi || loi.length > 0 || dangLuu} onClick={() => setHoiLuu(true)} sx={{ background: NEN_DAU }}>
          Lưu đề
        </Button>
        <Button startIcon={<KeyboardArrowUp />} onClick={() => scrollTo({ top: 0, behavior: 'smooth' })}>
          Đầu trang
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

      <AnhTamCtx.Provider value={xemAnhTam}>
      <SuaAnhCtx.Provider value={suaAnh}>
      <Box
        component="article"
        sx={{
          ...TO_GIAY,
          // Nút thao tác mờ đi cho giống đề giấy, rõ lên khi rê chuột hoặc bấm vào câu đó. Màn chạm (không rê được) thì luôn rõ.
          '@media (hover: hover)': {
            '& .thao-tac': { opacity: 0.3, transition: 'opacity .15s' },
            '& .khoi:hover .thao-tac, & .khoi:focus-within .thao-tac': { opacity: 1 },
            '& .nut-phuong-an': { opacity: 0 },
            '& .phuong-an:hover .nut-phuong-an, & .phuong-an:focus-within .nut-phuong-an': { opacity: 1 },
          },
          '@media (hover: none)': { '& .nut-phuong-an': { position: 'static !important' } },
        }}
      >
        <TieuDe tieuDe={ban.tieuDe} onSua={(tieuDe) => setBan({ ...ban, tieuDe })} />
        <DongDeBai />

        {ban.nhom.map((n, i) => (
          <Box key={i} sx={{ mt: i ? 3 : 1 }}>
            <Box className="khoi" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 0.5, fontWeight: 700 }}>
              <span>{soLaMa(i + 1)}.</span>
              <TruongChu
                value={n.ten ?? tenPhanMacDinh(n)}
                onChange={(ten) => suaNhom(i, (x) => ({ ...x, ten }))}
                placeholder={tenPhanMacDinh(n)}
                nhan={`Tên phần ${i + 1}`}
                style={{ fieldSizing: 'content', width: 'auto', maxWidth: '100%' }}
              />
              <span>{diemPhan(n)}</span>
              <Box className="thao-tac" sx={{ ml: 'auto', display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                <NutNho chu="↑" nhan="Đưa phần lên" tat={i === 0} onClick={() => setBan({ ...ban, nhom: doiCho(ban.nhom, i, -1) })} />
                <NutNho chu="↓" nhan="Đưa phần xuống" tat={i === ban.nhom.length - 1} onClick={() => setBan({ ...ban, nhom: doiCho(ban.nhom, i, 1) })} />
                {!n.ngu_lieu && <NutNho chu="+ Đoạn đọc" nhan="Gắn đoạn đọc cho phần này" onClick={() => datNguLieu(i, { loai: 'passage', text: '' })} />}
                {!n.ngu_lieu && <NutNho chu="+ Bài nghe" nhan="Gắn bài nghe cho phần này" onClick={() => datNguLieu(i, { loai: 'audio', url: '' })} />}
                <NutNho chu="Xoá phần" nhan="Xoá cả phần này và các câu trong phần" tat={ban.nhom.length === 1 && n.cau.length === 0} onClick={() => setBan({ ...ban, nhom: ban.nhom.length === 1 ? [{ ngu_lieu: null, cau: [] }] : ban.nhom.filter((_, k) => k !== i) })} />
              </Box>
            </Box>

            {n.ngu_lieu?.loai === 'passage' && (
              <Box sx={{ mb: 1, pl: 1, borderLeft: '3px solid #90caf9' }}>
                <TruongChu anh value={n.ngu_lieu.text ?? ''} onChange={(text) => datNguLieu(i, { loai: 'passage', text })} placeholder="Dán hoặc gõ đoạn đọc vào đây" nhan="Đoạn đọc" style={{ textAlign: 'justify' }} />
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
                <Box key={c.id} className="khoi" sx={{ mt: 0.5, ml: -1, pl: 0.5, borderLeft: `3px solid ${l ? '#ef5350' : 'transparent'}`, display: 'flex', flexDirection: { xs: 'column-reverse', md: 'row' }, columnGap: 2 }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {dang ? (
                      <dang.Soan dau={`Câu ${stt}:`} cau={nguon} onChange={(moi: object) => suaCau(i, k, (x) => ({ id: x.id, type: x.type, v: x.v, diem: x.diem, ...moi }) as CauGoc)} />
                    ) : (
                      <Box sx={{ fontStyle: 'italic' }}><b>Câu {stt}:</b> (Dạng câu “{c.type}” chưa sửa được trong app; đề giữ nguyên câu này.)</Box>
                    )}
                    {l && <Box sx={{ color: '#d32f2f', fontSize: '0.9rem', fontFamily: 'system-ui, sans-serif', pl: 1 }}>⚠ {l}</Box>}
                  </Box>
                  <Box sx={{ flexShrink: 0, width: { md: 104 }, display: 'flex', flexDirection: { md: 'column' }, alignItems: { xs: 'center', md: 'flex-start' }, gap: 0.5 }}>
                    <Box sx={{ fontSize: '1rem', color: '#546e7a', whiteSpace: 'nowrap' }}>
                      <input
                        type="number"
                        min={0.25}
                        max={100}
                        step={0.25}
                        value={c.diem}
                        aria-label={`Điểm câu ${stt}`}
                        onChange={(e) => suaCau(i, k, (x) => ({ ...x, diem: Number(e.target.value) }))}
                        style={{ width: '3.8em', font: 'inherit', color: 'inherit', border: '1px solid #cfd8dc', borderRadius: 4, textAlign: 'center' }}
                      />
                      {' '}điểm
                    </Box>
                    <Box className="thao-tac" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(5, auto)', md: 'repeat(2, auto)' }, gap: 0.5 }}>
                      <NutNho chu="↑" nhan={`Đưa câu ${stt} lên`} tat={k === 0} onClick={() => suaNhom(i, (x) => ({ ...x, cau: doiCho(x.cau, k, -1) }))} />
                      <NutNho chu="↓" nhan={`Đưa câu ${stt} xuống`} tat={k === n.cau.length - 1} onClick={() => suaNhom(i, (x) => ({ ...x, cau: doiCho(x.cau, k, 1) }))} />
                      <NutNho chu="⧉" nhan={`Nhân đôi câu ${stt}`} onClick={() => nhanDoiCau(i, k)} />
                      <NutNho chu="🖼" nhan={`Chèn hình vào câu ${stt} (hoặc dán hình bằng Ctrl+V ngay trong ô chữ)`} onClick={() => chonAnh(i, k)} />
                      <NutNho chu="×" nhan={`Xoá câu ${stt}`} onClick={() => suaNhom(i, (x) => ({ ...x, cau: x.cau.filter((_, j) => j !== k) }))} />
                    </Box>
                  </Box>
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
      </SuaAnhCtx.Provider>
      </AnhTamCtx.Provider>
      {catDang && <CatAnh src={catDang.src} onXong={catDang.xong} />}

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
