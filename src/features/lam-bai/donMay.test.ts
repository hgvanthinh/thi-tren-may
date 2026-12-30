import { describe, it, expect } from 'vitest';
import { GIU_BAI_MS, duCau, khoaCanXoa, khoaSauKhiNop } from './donMay';

const NAY = 1e12;
const bai = (them: object = {}) => ({ baiId: 'x', doiCho: {}, suaLuc: NAY - GIU_BAI_MS - 1, ...them });

describe('dọn bài trên máy phòng máy', () => {
  it('có biên nhận thì xoá bài và đề của bài đó', () => {
    expect(khoaSauKhiNop({ baiId: 'ca_hs', maBam: 'abc' })).toEqual(['bai:ca_hs', 'de:abc']);
  });

  it('mở trang: xoá đề không còn phiên nào dùng và bài cũ máy chủ đã nhận đủ', () => {
    const muc = [
      { khoa: 'bai:a', gia: bai() },
      { khoa: 'bai:b', gia: bai({ suaLuc: undefined }) },
      { khoa: 'bai:c', gia: bai({ daNop: true }) },
      { khoa: 'de:cu', gia: {} },
      { khoa: 'de:dang', gia: {} },
      { khoa: 'phien', gia: {} },
    ];
    expect(khoaCanXoa(muc, { baiId: 'dang', maBam: 'dang' }, NAY)).toEqual(['bai:a', 'bai:b', 'bai:c', 'de:cu']);
  });

  it('không bao giờ xoá bài còn câu chưa gửi được, bài đang thi, hay bài mới', () => {
    const muc = [
      { khoa: 'bai:chua_gui', gia: bai({ doiCho: { q1: 3 } }) },
      { khoa: 'bai:chua_gui_ban_cu', gia: bai({ doiCho: { q1: 3 }, suaLuc: undefined, daNop: true }) },
      { khoa: 'bai:dang', gia: bai() },
      { khoa: 'bai:moi', gia: bai({ suaLuc: NAY - 1000 }) },
      { khoa: 'bai:la', gia: 'khong doc duoc' },
    ];
    expect(khoaCanXoa(muc, { baiId: 'dang', maBam: 'm' }, NAY)).toEqual([]);
  });
});

describe('biên nhận thiếu câu', () => {
  it('máy còn nhiều câu hơn biên nhận thì giữ bản trên máy', () => {
    expect(duCau({ bai: { q1: 1, q2: 2 } }, 1)).toBe(false);
    expect(duCau({ bai: { q1: 1 } }, 1)).toBe(true);
    expect(duCau(undefined, 0)).toBe(true);
  });
});
