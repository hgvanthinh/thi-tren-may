// Chứng minh luật chặn có tác dụng: tạo tạm tệp vi phạm, dependency-cruiser phải báo đúng luật.
import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const goc = join(import.meta.dirname, '../..');
const thu = join(goc, 'src/app/__vi-pham-thu__');

function chay(tenTep: string, noiDung: string): string {
  mkdirSync(thu, { recursive: true });
  writeFileSync(join(thu, tenTep), noiDung);
  try {
    execFileSync(process.execPath, [join(goc, 'node_modules/dependency-cruiser/bin/dependency-cruiser.mjs'), 'src/app/__vi-pham-thu__', '--config', '.dependency-cruiser.cjs', '--output-type', 'err'], { cwd: goc, stdio: 'pipe' });
    return '';
  } catch (e) {
    return String((e as { stdout?: Buffer }).stdout ?? e);
  } finally {
    rmSync(join(thu, tenTep));
  }
}

afterAll(() => rmSync(thu, { recursive: true, force: true }));

describe('luật chặn dependency-cruiser', () => {
  it('front-end nhập server.ts của dạng câu → hỏng', () => {
    expect(chay('a.ts', "import '../../question-types/trac-nghiem/server';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('front-end nhập registry.server → hỏng', () => {
    expect(chay('b.ts', "import '../../question-types/registry.server';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('front-end nhập module chấm điểm (kể cả qua index) → hỏng', () => {
    expect(chay('c.ts', "import '../../modules/cham-diem';\n")).toContain('front-end-khong-nhap-ma-may-chu');
  });
  it('trang nhập thẳng một dạng câu cụ thể → hỏng', () => {
    expect(chay('dd.ts', "import '../../question-types/trac-nghiem/client';\n")).toContain('loi-khong-nhap-dang-cau-cu-the');
  });
  it('nhập sâu vào trong module → hỏng', () => {
    expect(chay('e.ts', "import '../../modules/de-thi/dongBang';\n")).toContain('ngoai-module-chi-qua-index');
  });
});
