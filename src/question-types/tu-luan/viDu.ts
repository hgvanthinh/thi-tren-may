import type { ViDuDangCau } from '../_contract/types';

const src = { de: 'Tạo bài trình chiếu 5 trang giới thiệu về quê hương em. Lưu tệp vào thư mục Documents.', noi_lam: 'may_tinh' as const };
export const viDu: ViDuDangCau<typeof src, undefined> = {
  src,
  srcKhacDapAn: src,
  dung: undefined,
  sai: [],
  saiKhuon: [{ viet: 'bài làm' }, 'x', 1, null],
};
