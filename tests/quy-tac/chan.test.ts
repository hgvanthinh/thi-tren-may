// Chứng minh luật chặn có tác dụng: tạo tạm tệp vi phạm, dependency-cruiser phải báo đúng luật.
import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const goc = join(import.meta.dirname, '../..');
const THU = 'src/pages/__vi-pham-thu__';
const THU_HS = 'src/pages/hoc-sinh/__vi-pham-thu__';

function chay(tenTep: string, noiDung: string, thuMuc = THU): string {
  const thu = join(goc, thuMuc);
  mkdirSync(thu, { recursive: true });
  writeFileSync(join(thu, tenTep), noiDung);
  try {
    execFileSync(process.execPath, [join(goc, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'), thuMuc, '--config', '.dependency-cruiser.cjs', '--output-type', 'err'], { cwd: goc, stdio: 'pipe' });
    return '';
  } catch (e) {
    return String((e as { stdout?: Buffer }).stdout ?? e);
  } finally {
    rmSync(join(thu, tenTep));
  }
}

afterAll(() => {
  rmSync(join(goc, THU), { recursive: true, force: true });
  rmSync(join(goc, THU_HS), { recursive: true, force: true });
});

describe('luật chặn dependency-cruiser', () => {
  it('front-end nhập server.ts của dạng câu → hỏng', () => {
    expect(chay('a.ts', "import '../../question-types/trac-nghiem/server';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('front-end nhập registry.server → hỏng', () => {
    expect(chay('b.ts', "import '../../question-types/registry.server';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('front-end nhập module chấm điểm (kể cả qua index) → hỏng', () => {
    expect(chay('c.ts', "import '../../features/cham-diem';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('trang nhập thẳng một dạng câu cụ thể → hỏng', () => {
    expect(chay('dd.ts', "import '../../question-types/trac-nghiem/client';\n")).toContain('loi-khong-nhap-dang-cau-cu-the');
  });
  it('nhập sâu vào trong feature → hỏng', () => {
    expect(chay('e.ts', "import '../../features/de-thi/dongBang';\n")).toContain('ngoai-module-chi-qua-index');
  });
  it('trang học sinh nhập Firebase SDK → hỏng', () => {
    expect(chay('f.ts', "import 'firebase/firestore';\n", THU_HS)).toContain('hoc-sinh-khong-firebase-mui');
  });
  it('trang học sinh kéo Firebase gián tiếp qua feature của giáo viên → hỏng', () => {
    expect(chay('g.ts', "import '../../../features/ca-thi';\n", THU_HS)).toContain('hoc-sinh-khong-firebase-mui');
  });
  it('trang học sinh nhập MUI → hỏng', () => {
    expect(chay('h.ts', "import '@mui/material/Button';\n", THU_HS)).toContain('hoc-sinh-khong-firebase-mui');
  });
});
