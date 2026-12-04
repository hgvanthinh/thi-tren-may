import { describe, it, expect } from 'vitest';
import { server } from './server';

describe('trac-nghiem', () => {
  const { key } = server.split({ de: 'Q', phuong_an: ['a', 'b', 'c'], dung: 2 });
  it.each([
    [{ chon: 2 }, 1],
    [{ chon: 0 }, 0],
    [{ chon: 5 }, 0],
  ])('chấm %j → %d', (a, tiLe) => expect(server.grade(a, key, [], 1).tiLe).toBe(tiLe));
  it('đề gốc có đáp án ngoài phạm vi bị từ chối', () => {
    expect(server.sourceSchema.safeParse({ de: 'Q', phuong_an: ['a', 'b'], dung: 3 }).success).toBe(false);
  });
});
