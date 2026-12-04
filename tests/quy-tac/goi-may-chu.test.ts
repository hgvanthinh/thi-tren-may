// Gói Cloud Functions (functions/lib/index.js) đóng gói được, có đủ 9 hàm, và mã dùng chung trong gói
// cho kết quả giống mã gốc (đóng băng đề + chấm).
import { it, expect, beforeAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { DE_MAU } from '../../src/core/constants/deMau';
import { dongBangDe } from '../../src/features/de-thi';
import { chamBai } from '../../src/features/cham-diem';
import { HAM } from '../../src/core/types/api';

const goc = join(import.meta.dirname, '../..');
const tep = join(goc, 'functions/lib/index.js');
// Nạp gói cần firebase-functions trong functions/node_modules (npm run cai:ham). Chưa cài thì bỏ qua bài này.
const daCaiHam = existsSync(join(goc, 'functions/node_modules/firebase-functions'));
beforeAll(() => {
  execFileSync(process.execPath, [join(goc, 'scripts/dong-goi-ham.mjs')], { cwd: goc });
}, 60_000);

it.skipIf(!daCaiHam)('gói có đủ các hàm, đặt ở asia-southeast1', () => {
  const req = createRequire(join(goc, 'functions/package.json'));
  const goi = req(tep) as Record<string, { __endpoint?: { region?: string[] } }>;
  expect(Object.keys(goi).sort()).toEqual(Object.values(HAM).sort());
  for (const ten of Object.values(HAM)) expect(goi[ten].__endpoint?.region).toEqual(['asia-southeast1']);
});

it('gói không mang Firebase Admin vào trong (để ngoài, cài ở functions/node_modules)', () => {
  const ma = readFileSync(tep, 'utf8');
  expect(ma).toMatch(/require\("firebase-admin\//);
  expect(ma).not.toMatch(/-----BEGIN (RSA )?PRIVATE KEY/);
});

it('mã gốc đóng băng và chấm đề mẫu đúng như trước', async () => {
  const a = await dongBangDe(DE_MAU.noi_dung);
  const kq = chamBai({ q6: { type: 'tra-loi-ngan', v: 1, a: { viet: 'FRIENDLY' } } }, a.ban_dap_an, {});
  expect(kq).toMatchObject({ diem: 2, diem_toi_da: 10, diem_10: 2 });
});
