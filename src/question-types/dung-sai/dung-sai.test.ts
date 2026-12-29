import { describe, it, expect } from 'vitest';
import { server } from './server';

describe('dung-sai: chấm bậc theo số ý đúng', () => {
  const { key } = server.split({ de: 'Q', y: ['a', 'b', 'c', 'd'], dung: [true, false, true, false] });
  it.each([
    [[false, true, false, true], 0],
    [[true, true, false, true], 0.1],
    [[true, false, false, true], 0.25],
    [[true, false, true, true], 0.5],
    [[true, false, true, false], 1],
    [[true, null, null, null], 0.1],
  ])('%j → %d', (chon, tiLe) => expect(server.grade({ chon }, key, [], 1).tiLe).toBe(tiLe));
});

describe('dung-sai: chấm đều từng ý', () => {
  const src = { de: 'Q', y: ['a', 'b', 'c', 'd'], dung: [true, false, true, false] };
  const { key, pub } = server.split({ ...src, deu: true });
  it.each([
    [[false, true, false, true], 0],
    [[true, true, false, true], 0.25],
    [[true, false, false, true], 0.5],
    [[true, false, true, true], 0.75],
    [[true, false, true, false], 1],
    [[true, null, null, null], 0.25],
  ])('%j → %d', (chon, tiLe) => expect(server.grade({ chon }, key, [], 1).tiLe).toBe(tiLe));
  it('cách chấm đi theo đề qua bước kiểm khuôn, không xuống máy học sinh', () => {
    expect(server.sourceSchema.parse({ ...src, deu: true }).deu).toBe(true);
    expect(pub).toEqual(server.split(src).pub);
  });
  it('không bật thì bản đáp án như cũ', () => expect(server.split({ ...src, deu: false }).key).toEqual({ dung: src.dung }));
});
