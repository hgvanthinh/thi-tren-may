import { describe, it, expect } from 'vitest';
import { server } from './server';
import { chuanHoa } from './shared';

describe('tra-loi-ngan', () => {
  const { key } = server.split({ de: 'Q', dap_an: ["Don't", 'to'] });
  it('chuẩn hoá hoa/thường, khoảng trắng, nháy cong', () => {
    expect(chuanHoa('  DON\u2019T   ')).toBe("don't");
    expect(server.grade({ viet: 'don\u2019t' }, key, [], 1).tiLe).toBe(1);
    expect(server.grade({ viet: ' TO ' }, key, [], 1).tiLe).toBe(1);
  });
  it('cách viết được chấp nhận thêm sau', () => {
    expect(server.grade({ viet: 'for' }, key, [], 1).tiLe).toBe(0);
    expect(server.grade({ viet: 'for' }, key, ['FOR'], 1).tiLe).toBe(1);
  });
  it('bỏ trống không khớp đáp án rỗng', () => expect(server.grade({ viet: '   ' }, key, [''], 1).tiLe).toBe(0));
});
