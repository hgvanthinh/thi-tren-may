// Link ngắn /123456 → /hs/#123456: chạy đúng đoạn script trong index.html với location giả.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const ma = /<script id="link-ngan">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

function chuyenToi(pathname: string): string | null {
  let den: string | null = null;
  new Function('location', ma)({ pathname, replace: (u: string) => (den = u) });
  return den;
}

describe('link ngắn cho học sinh', () => {
  it('có đoạn script trong index.html', () => expect(ma).toContain('/hs/#'));

  it.each([
    ['/769788', '/hs/#769788'],
    ['/769788/', '/hs/#769788'],
  ])('%s → %s', (vao, ra) => expect(chuyenToi(vao)).toBe(ra));

  it.each(['/', '/favicon.png', '/hs/', '/gv/', '/12345', '/1234567', '/76978a', '/769788/x'])('%s: không chuyển', (vao) =>
    expect(chuyenToi(vao)).toBeNull(),
  );
});
