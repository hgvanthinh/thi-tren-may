// Bộ kiểm tra chung: tự chạy cho MỌI dạng câu trong sổ đăng ký (contracts/dang-cau.md, 7 luật).
import { describe, it, expect } from 'vitest';
import { dangCauServer } from '../registry.server';
import { dangCauClient } from '../registry.client';
import { dangCauNhap } from '../registry.import';
import { dangCauSoan } from '../registry.soan';
import type { BatKyViDu } from './types';
import { DANG_NGOAI_MAY } from '../../core/utils/tinhChatDe';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MAU_DO } from './inBai';

const viDuTheoThuMuc = import.meta.glob<{ viDu: BatKyViDu }>('../*/viDu.ts', { eager: true });
const viDuCua = (id: string) => viDuTheoThuMuc[`../${id}/viDu.ts`]?.viDu;

/** Mọi chuỗi ≥ 3 ký tự nằm trong bản đáp án. */
function chuoiTrong(x: unknown): string[] {
  if (typeof x === 'string') return x.length >= 3 ? [x] : [];
  if (x && typeof x === 'object') return Object.values(x).flatMap(chuoiTrong);
  return [];
}

it('7. sổ client và sổ server có cùng danh sách dạng câu và phiên bản', () => {
  const tom = (r: Record<string, { id: string; version: number }>) => Object.values(r).map((d) => `${d.id}@${d.version}`).sort();
  expect(tom(dangCauClient)).toEqual(tom(dangCauServer));
});

it('7b. danh sách dạng câu làm ngoài máy ở core khớp cờ ngoaiMay của sổ', () => {
  expect(Object.values(dangCauServer).filter((d) => d.ngoaiMay).map((d) => d.id)).toEqual(DANG_NGOAI_MAY);
  expect(Object.values(dangCauClient).filter((d) => d.ngoaiMay).map((d) => d.id)).toEqual(DANG_NGOAI_MAY);
});

it('8. sổ import chỉ chứa dạng câu có ở sổ server, cùng phiên bản, điểm mặc định dương', () => {
  const server = Object.values(dangCauServer).map((d) => `${d.id}@${d.version}`);
  for (const d of dangCauNhap) {
    expect(server).toContain(`${d.id}@${d.version}`);
    expect(d.diem).toBeGreaterThan(0);
  }
});

it('9. sổ import viết được câu ví dụ thành chữ, có đáp án', () => {
  const vb = Object.fromEntries(dangCauNhap.map((d) => [d.id, d.vanBan(viDuCua(d.id)?.src)]));
  expect(vb['trac-nghiem'].dong.map((d) => d.chu)).toEqual(['A. on', 'B. in', 'C. at', 'D. of']);
  expect(vb['trac-nghiem'].dong.map((d) => d.dapAn)).toEqual(['Đúng', undefined, undefined, undefined]);
  expect(vb['trac-nghiem'].dapAn).toBe('A');
  expect(vb['dung-sai'].dong[1]).toEqual({ chu: 'b) She goes to school by bike.', dapAn: 'Đúng' });
  expect(vb['dung-sai'].dong[0].dapAn).toBe('Sai');
  expect(vb['dung-sai'].dapAn).toBe('a) Sai; b) Đúng; c) Đúng; d) Sai');
  expect(vb['tra-loi-ngan'].dong[0].dapAn).toBe('friendly');
  expect(vb['tra-loi-ngan'].dapAn).toBe('friendly');
  for (const d of dangCauNhap) expect(d.vanBan({}).dapAn).toBe(''); // câu hỏng khuôn không làm vỡ trang
});

describe.each(Object.values(dangCauServer).map((d) => [d.id, d] as const))('dạng câu %s', (id, d) => {
  const vd = viDuCua(id);
  it('có tệp viDu.ts', () => expect(vd).toBeDefined());
  if (!vd) return;
  const { pub, key } = d.split(d.sourceSchema.parse(vd.src));

  if (d.ngoaiMay) {
    it('câu làm ngoài máy: bản học sinh đúng khuôn, không nhận câu trả lời nào, luôn 0 điểm máy', () => {
      expect(d.publicSchema.safeParse(pub).success).toBe(true);
      expect(d.shuffle(pub, 42)).toEqual(pub);
      for (const a of [undefined, null, {}, ...vd.saiKhuon]) {
        expect(d.answerSchema.safeParse(a).success).toBe(false);
        expect(d.grade(a, key, [], d.version).tiLe).toBe(0);
      }
    });
    return;
  }

  it('1. bản học sinh đúng khuôn và không mang thông tin đáp án', () => {
    expect(d.publicSchema.safeParse(pub).success).toBe(true);
    expect(d.split(d.sourceSchema.parse(vd.srcKhacDapAn)).pub).toEqual(pub);
    const json = JSON.stringify(pub).toLowerCase();
    for (const s of chuoiTrong(key)) expect(json).not.toContain(s.toLowerCase());
  });

  it('2. bỏ trống được 0 điểm', () => {
    for (const rong of [undefined, null, {}]) expect(d.grade(rong, key, [], d.version).tiLe).toBe(0);
  });

  it('3. chấm hai lần như nhau, điểm trong khoảng 0..1', () => {
    for (const a of [vd.dung, ...vd.sai, ...vd.saiKhuon]) {
      const r1 = d.grade(a, key, [], d.version);
      expect(d.grade(a, key, [], d.version)).toEqual(r1);
      expect(r1.tiLe).toBeGreaterThanOrEqual(0);
      expect(r1.tiLe).toBeLessThanOrEqual(1);
    }
  });

  it('4. đúng được trọn điểm, sai được dưới trọn điểm', () => {
    expect(d.grade(vd.dung, key, [], d.version).tiLe).toBe(1);
    for (const a of vd.sai) expect(d.grade(a, key, [], d.version).tiLe).toBeLessThan(1);
  });

  it('5. xáo cùng hạt giống ra cùng thứ tự, giữ tập chỉ số gốc, trả lời theo gốc vẫn đúng', () => {
    for (const seed of [1, 42, 987654321]) {
      const x = d.shuffle(pub, seed);
      expect(d.shuffle(pub, seed)).toEqual(x);
      expect(d.publicSchema.safeParse(x).success).toBe(true);
      const goc = (p: unknown) => JSON.stringify(p).match(/"goc":\d+/g)?.sort() ?? [];
      expect(goc(x)).toEqual(goc(pub));
    }
    expect(d.grade(vd.dung, key, [], d.version).tiLe).toBe(1);
  });

  it('6. gói sai khuôn bị từ chối và chấm ra 0, không ném lỗi', () => {
    for (const a of vd.saiKhuon) {
      expect(d.answerSchema.safeParse(a).success).toBe(false);
      expect(d.grade(a, key, [], d.version).tiLe).toBe(0);
    }
  });
});

it('11. mọi dạng câu có bản in; câu học sinh đã trả lời được đánh dấu đỏ, bỏ trống thì không', () => {
  for (const d of Object.values(dangCauServer)) {
    const c = dangCauClient[d.id];
    const vd = viDuCua(d.id);
    const { pub } = d.split(d.sourceSchema.parse(vd.src));
    const trong = renderToStaticMarkup(createElement(c.InBai, { pub, ans: undefined }));
    expect(trong.length).toBeGreaterThan(0);
    expect(trong).not.toContain(MAU_DO);
    if (d.ngoaiMay) continue;
    for (const a of [vd.dung, ...vd.sai]) {
      const html = renderToStaticMarkup(createElement(c.InBai, { pub, ans: a }));
      if (c.isAnswered(a) || c.isPartial(a)) expect(html).toContain(MAU_DO);
      else expect(html).not.toContain(MAU_DO);
    }
  }
});

it('10. sổ soạn câu có cùng danh sách dạng câu; câu trống chưa lưu được; câu ví dụ lưu được và qua sourceSchema', () => {
  const tom = (r: { id: string; version: number }[]) => r.map((d) => `${d.id}@${d.version}`).sort();
  expect(tom([...dangCauSoan])).toEqual(tom(Object.values(dangCauServer)));
  for (const d of dangCauSoan) {
    expect(d.kiem(d.moi())).not.toBeNull();
    const src = viDuCua(d.id).src;
    expect(d.kiem(src)).toBeNull();
    expect(dangCauServer[d.id].sourceSchema.safeParse(src).success).toBe(true);
  }
});
