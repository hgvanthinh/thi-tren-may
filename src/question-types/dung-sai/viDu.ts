import type { ViDuDangCau } from '../_contract/types';

const src = {
  de: 'Read the passage. Is each statement true or false?',
  y: ['Mai lives in a big city.', 'She goes to school by bike.', 'She helps her parents after school.', 'She thinks village life is always exciting.'],
  dung: [false, true, true, false],
};
export const viDu: ViDuDangCau<typeof src, { chon: (boolean | null)[] }> = {
  src,
  srcKhacDapAn: { ...src, dung: [true, true, false, false] },
  dung: { chon: [false, true, true, false] },
  sai: [{ chon: [true, true, true, false] }, { chon: [null, null, null, null] }, { chon: [true, false, false, true] }],
  saiKhuon: [{ chon: [true, false] }, { chon: ['Đ', 'S', 'S', 'Đ'] }, { chon: [true, false, true, false, true] }, null, 'DSSD'],
};
