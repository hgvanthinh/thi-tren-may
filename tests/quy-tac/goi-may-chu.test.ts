// Gói mã máy chủ cho hàm edge chạy được và cho kết quả giống mã gốc.
import { it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DE_MAU } from '../../src/dung-chung/de-mau';
import { dongBangDe } from '../../src/modules/de-thi';

const goc = join(import.meta.dirname, '../..');
beforeAll(() => {
  execFileSync(process.execPath, [join(goc, 'scripts/dong-goi-may-chu.mjs')], { cwd: goc });
});

it('gói may-chu.js đóng băng và chấm giống mã gốc', async () => {
  const goi = await import(/* @vite-ignore */ pathToFileURL(join(goc, 'supabase/functions/_shared/may-chu.js')).href);
  const a = await goi.dongBangDe(DE_MAU.noi_dung);
  expect(a).toEqual(await dongBangDe(DE_MAU.noi_dung));
  const kq = goi.chamBai({ q6: { type: 'tra-loi-ngan', v: 1, a: { viet: 'FRIENDLY' } } }, a.ban_dap_an, {});
  expect(kq).toMatchObject({ diem: 2, diem_toi_da: 10, diem_10: 2 });
});
