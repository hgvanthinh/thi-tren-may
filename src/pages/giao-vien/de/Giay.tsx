// "Tờ giấy" của đề, dùng chung cho trang xem và trang soạn: kiểu chữ, phần tiêu đề hai cột như đề kiểm tra giấy, tên phần.
import type { CSSProperties } from 'react';
import Box from '@mui/material/Box';
import { tongDiem, type NhomGoc, type TieuDeDe } from '../../../features/kho-de';
import { dangCauNhap } from '../../../question-types/registry.import';
import { TruongChu } from '../../../question-types/_contract/TruongChu';

export const soDiem = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');

export const TO_GIAY = {
  maxWidth: 940,
  mx: 'auto',
  p: { xs: 2, md: 5 },
  bgcolor: '#fff',
  border: '1px solid #cfd8dc',
  borderRadius: 1,
  boxShadow: '0 2px 10px rgba(0,0,0,.08)',
  color: '#000',
  fontFamily: "'Times New Roman', Times, serif",
  fontSize: '1.15rem',
  lineHeight: 1.4,
  '& p': { m: 0 },
} as const;

/** Tên phần: do giáo viên đặt, không có thì theo dạng câu ("PHẦN TRẮC NGHIỆM"). */
export function tenPhanMacDinh(n: NhomGoc): string {
  const dang = new Set(n.cau.map((c) => c.type));
  const ten = dang.size === 1 ? dangCauNhap.find((d) => dang.has(d.id))?.ten : undefined;
  return ten ? `PHẦN ${ten.toUpperCase()}` : 'PHẦN CÂU HỎI';
}
export const diemPhan = (n: NhomGoc) => `(${soDiem(tongDiem({ nhom: [n] }))} điểm)`;

const GACH = { width: 120, mx: 'auto', mt: 0.5, borderTop: '1px solid #000' } as const;

/** Trường và mã đề bên trái; kì kiểm tra, môn, thời gian bên phải. Có `onSua` thì bấm vào chữ là sửa, không thì chỉ hiện mục có chữ. */
export function TieuDe({ tieuDe, onSua }: { tieuDe: TieuDeDe; onSua?(t: TieuDeDe): void }) {
  const muc = (k: keyof TieuDeDe, nhan: string, goiY: string, style: CSSProperties) => {
    const s: CSSProperties = { textAlign: 'center', fontWeight: 700, ...style };
    if (!onSua) return tieuDe[k] ? <div style={s}>{tieuDe[k]}</div> : null;
    return <TruongChu value={tieuDe[k]} onChange={(v) => onSua({ ...tieuDe, [k]: v })} nhan={nhan} placeholder={goiY} style={s} />;
  };
  const HOA: CSSProperties = { textTransform: 'uppercase' };
  const hien = (k: keyof TieuDeDe) => !!onSua || !!tieuDe[k];
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 3fr' }, columnGap: 2, rowGap: 2, alignItems: 'start' }}>
      <div>
        {muc('truong', 'Tên trường', 'Trường THCS …', HOA)}
        {hien('truong') && <Box sx={GACH} />}
        {hien('maDe') && (
          <Box sx={{ mt: 2, mx: 'auto', width: 190, py: 0.75, px: 1, border: '1px solid #000', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 700 }}>
            <span style={{ whiteSpace: 'nowrap' }}>Mã đề&nbsp;</span>
            {onSua ? <div style={{ width: 60 }}>{muc('maDe', 'Mã đề', '……', { textAlign: 'left' })}</div> : tieuDe.maDe}
          </Box>
        )}
      </div>
      <div>
        {muc('kyThi', 'Tên bài kiểm tra', 'Đề kiểm tra cuối kì I năm học 20… – 20…', HOA)}
        {muc('mon', 'Môn, lớp', 'Môn: … lớp …', HOA)}
        {muc('thoiGian', 'Thời gian làm bài', 'Thời gian làm bài: 45 phút, không kể thời gian phát đề', { fontWeight: 400, fontStyle: 'italic' })}
        {(hien('kyThi') || hien('mon') || hien('thoiGian')) && <Box sx={GACH} />}
      </div>
    </Box>
  );
}

export const DongDeBai = () => <Box sx={{ mt: 3, textAlign: 'center', fontWeight: 700 }}>ĐỀ BÀI:</Box>;
