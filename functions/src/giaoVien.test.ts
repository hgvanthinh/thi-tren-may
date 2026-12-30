// Kết thúc ca trên kho giả trong bộ nhớ: hỏng giữa chừng phải gọi lại được.
import { describe, it, expect, vi } from 'vitest';

const kho = vi.hoisted(() => {
  const tai = new Map<string, Record<string, unknown>>();
  const ref = (duong: string) => ({
    duong,
    get: async () => ({ exists: tai.has(duong), data: () => tai.get(duong) }),
  });
  const db = {
    collection: (ten: string) => ({
      doc: (id: string) => ref(ten + '/' + id),
      where: (_t: string, _p: string, caId: string) => ({
        select: () => ({
          get: async () => ({ docs: [...tai.keys()].filter((k) => k.startsWith(ten + '/') && tai.get(k)!.caId === caId).map((k) => ({ ref: ref(k) })) }),
        }),
      }),
    }),
    runTransaction: async <T>(viec: (tx: unknown) => Promise<T>) =>
      viec({
        get: (r: { get(): unknown }) => r.get(),
        update: (r: { duong: string }, x: object) => void tai.set(r.duong, { ...tai.get(r.duong), ...x }),
        delete: (r: { duong: string }) => void tai.delete(r.duong),
      }),
  };
  return { tai, db, hongDapAn: { con: 0 } };
});

vi.mock('firebase-functions/v2/https', () => ({ onCall: (_o: unknown, h: unknown) => h }));
vi.mock('firebase-functions/v2/scheduler', () => ({ onSchedule: (_o: unknown, h: unknown) => h }));
vi.mock('./nen', () => ({
  db: kho.db,
  BAT_APP_CHECK: false,
  bocLoi: (_t: string, viec: () => unknown) => viec(),
  canGiaoVien: () => 'gvA',
  ghiSuKien: () => {},
  layDapAn: async () => {
    if (kho.hongDapAn.con-- > 0) throw new Error('mat_mang');
    return { banDapAn: {} };
  },
  layDeDongBang: async () => ({}),
  maNgauNhien: () => 'ABCDEF',
  maPhongNgauNhien: () => '000000',
}));

const { ketThucCa } = await import('./giaoVien');
const goi = () => (ketThucCa as unknown as (req: unknown) => Promise<{ soBai: number }>)({ auth: { uid: 'gvA' }, data: { caId: 'ca1' } });

describe('kết thúc ca', () => {
  it('chốt hỏng giữa chừng thì gọi lại chốt nốt, không kẹt "đang làm"', async () => {
    const han = Date.now() + 60 * 60_000;
    kho.tai.set('caThi/ca1', { gvId: 'gvA', maPhong: '123456', snapId: 's', trangThai: 'mo', hanNop: han, chapNhan: {} });
    kho.tai.set('phong/123456', { caId: 'ca1' });
    kho.tai.set('baiLam/ca1_hs1', { caId: 'ca1', gvId: 'gvA', trangThai: 'dang_lam', vaoLuc: 1, baiLam: {}, hanNop: han });
    kho.hongDapAn.con = 1;
    await expect(goi()).rejects.toThrow('mat_mang');
    expect(kho.tai.get('caThi/ca1')!.trangThai).toBe('ket_thuc');
    expect(await goi()).toEqual({ soBai: 1 });
    expect(kho.tai.get('baiLam/ca1_hs1')).toMatchObject({ trangThai: 'da_nop', chotBoiGv: true });
    expect(await goi()).toEqual({ soBai: 0 });
  });
});
