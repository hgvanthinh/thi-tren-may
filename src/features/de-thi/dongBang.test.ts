import { describe, it, expect } from 'vitest';
import { dongBangDe } from '.';
import { DE_THU } from '../../../tests/deThu';

describe('đóng băng đề', () => {
  it('đề thử: 7 câu, 10 điểm, bản học sinh không chứa đáp án', async () => {
    const d = await dongBangDe(DE_THU.noi_dung);
    expect(Object.keys(d.ds_cau)).toHaveLength(7);
    expect(d.diem_toi_da).toBe(10);
    const json = JSON.stringify(d.ban_hs);
    expect(json).not.toMatch(/"dung"|"dap_an"|friendly|"key"/);
    expect(d.ma_bam).toMatch(/^[0-9a-f]{64}$/);
  });
  it('sửa đề gốc sau khi đóng băng không đổi bản đã đóng băng; cùng đề cho cùng mã băm', async () => {
    const goc = structuredClone(DE_THU.noi_dung);
    const d1 = await dongBangDe(goc);
    const truoc = JSON.stringify(d1.ban_hs);
    goc.nhom[0].cau[0].de = 'Đã sửa';
    expect(JSON.stringify(d1.ban_hs)).toBe(truoc);
    expect((await dongBangDe(DE_THU.noi_dung)).ma_bam).toBe(d1.ma_bam);
  });
  it('câu lỗi báo đúng mã câu; trùng mã câu bị từ chối; dạng câu lạ bị từ chối', async () => {
    const hong = structuredClone(DE_THU.noi_dung) as { nhom: { cau: Record<string, unknown>[] }[] };
    hong.nhom[0].cau[1].dung = 9;
    await expect(dongBangDe(hong)).rejects.toThrow('DE_LOI:q2');
    const trung = structuredClone(DE_THU.noi_dung) as { nhom: { cau: Record<string, unknown>[] }[] };
    trung.nhom[0].cau[1].id = 'q1';
    await expect(dongBangDe(trung)).rejects.toThrow('DE_LOI:q1');
    const la = structuredClone(DE_THU.noi_dung) as { nhom: { cau: Record<string, unknown>[] }[] };
    la.nhom[0].cau[0].type = 'keo-tha';
    await expect(dongBangDe(la)).rejects.toThrow('DE_LOI:q1');
  });
  it('tiêu đề đề giấy và tên phần chỉ để trình bày: không vào bản đóng băng', async () => {
    const { nhom } = DE_THU.noi_dung;
    const tran = await dongBangDe({ nhom });
    const co = await dongBangDe({ tieuDe: DE_THU.noi_dung.tieuDe, nhom: nhom.map((n) => ({ ...n, ten: 'PHẦN CHUNG' })) });
    expect(co.ma_bam).toBe(tran.ma_bam);
  });
  it('câu tự luận/thực hành: học sinh thấy đề và nơi làm, không vào đáp án, không tính điểm máy chấm', async () => {
    const tl = { id: 'tl1', type: 'tu-luan', v: 1, diem: 3, de: 'Tạo tệp Word ghi các hành vi bị cấm.', noi_lam: 'may_tinh' };
    const d = await dongBangDe({ nhom: [...DE_THU.noi_dung.nhom, { ngu_lieu: null, cau: [tl] }] });
    expect(d.diem_toi_da).toBe(10);
    expect(d.diem_ngoai_may).toBe(3);
    expect(d.ds_cau.tl1).toBeUndefined();
    expect(d.ban_dap_an.tl1).toBeUndefined();
    expect(d.ban_hs.nhom.at(-1)?.cau[0]).toEqual({ id: 'tl1', type: 'tu-luan', v: 1, diem: 3, pub: { de: tl.de, noi_lam: 'may_tinh' } });
    await expect(dongBangDe({ nhom: [{ ngu_lieu: null, cau: [tl] }] })).rejects.toThrow('DE_LOI:khong_cau_may');
    await expect(dongBangDe({ nhom: [{ ngu_lieu: null, cau: [DE_THU.noi_dung.nhom[0].cau[0], { ...tl, id: 'q1' }] }] })).rejects.toThrow('DE_LOI:q1');
  });
  it('lời thoại file nghe bị bỏ khỏi bản học sinh', async () => {
    const d = await dongBangDe({ nhom: [{ ngu_lieu: { loai: 'audio', url: 'https://x.test/a.mp3', ban_ghi: 'Bí mật lời thoại' }, cau: [DE_THU.noi_dung.nhom[0].cau[0]] }] });
    expect(JSON.stringify(d.ban_hs)).not.toContain('Bí mật');
  });
});
