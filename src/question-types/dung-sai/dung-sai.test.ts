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
