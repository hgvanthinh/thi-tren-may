import type { ViDuDangCau } from '../_contract/types';

const src = { de: 'Write the correct form of the word in brackets: The people in my village are very ___. (FRIEND)', dap_an: ['friendly'] };
export const viDu: ViDuDangCau<typeof src, { viet: string }> = {
  src,
  srcKhacDapAn: { ...src, dap_an: ['unfriendly'] },
  dung: { viet: '  Friendly ' },
  sai: [{ viet: 'friendy' }, { viet: '' }, { viet: 'friend' }],
  saiKhuon: [{ viet: 'x'.repeat(101) }, { viet: 1 }, 'friendly', { viet: 'friendly', them: 1 }],
};
