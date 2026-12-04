import type { ViDuDangCau } from '../_contract/types';

const src = { de: 'My brother is keen ___ playing football.', phuong_an: ['on', 'in', 'at', 'of'], dung: 0 };
export const viDu: ViDuDangCau<typeof src, { chon: number }> = {
  src,
  srcKhacDapAn: { ...src, dung: 2 },
  dung: { chon: 0 },
  sai: [{ chon: 1 }, { chon: 3 }],
  saiKhuon: [{ chon: '0' }, { chon: 9 }, { chon: 1.5 }, 'A', [0], { chon: 0, them: 1 }],
};
