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
  it('bỏ dấu câu cuối ở bài làm và đáp án', () => {
    expect(chuanHoa(' CPU. ')).toBe('cpu');
    expect(chuanHoa('Lặp!?…')).toBe('lặp');
    expect(chuanHoa('3.5')).toBe('3.5');
    expect(chuanHoa('?')).toBe('?');
    const k = server.split({ de: 'Q', dap_an: ['PhET.'] }).key;
    expect(server.grade({ viet: 'phet' }, k, [], 1).tiLe).toBe(1);
    expect(server.grade({ viet: 'PhET ,' }, k, [], 1).tiLe).toBe(1);
  });
  it('đề cũ lưu đáp án còn dấu câu cuối vẫn chấm đúng', () => {
    expect(server.grade({ viet: 'CPU' }, { dap_an: ['cpu.'] }, [], 1).tiLe).toBe(1);
    expect(server.grade({ viet: 'for' }, { dap_an: ['to'] }, ['for.'], 1).tiLe).toBe(1);
  });
  it('bỏ trống không khớp đáp án rỗng', () => expect(server.grade({ viet: '   ' }, key, [''], 1).tiLe).toBe(0));
});
