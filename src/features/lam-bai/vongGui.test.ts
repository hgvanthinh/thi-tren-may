import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { vongGui } from './vongGui';

describe('vòng gửi lưu bài', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const giaLap = () => {
    const cho: (() => void)[] = [];
    const gui = vi.fn(() => new Promise<number>((r) => cho.push(() => r(20))));
    return { gui, xong: () => cho.shift()!() };
  };

  it('có mạng lại lúc đang gửi: không chạy chồng, xong thì gửi sớm và vẫn chỉ một vòng', async () => {
    const { gui, xong } = giaLap();
    const v = vongGui(gui);
    await vi.advanceTimersByTimeAsync(1000);
    v.guiSom();
    v.guiSom();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(gui).toHaveBeenCalledTimes(1);
    xong();
    await vi.advanceTimersByTimeAsync(500);
    expect(gui).toHaveBeenCalledTimes(2);
    xong();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(gui).toHaveBeenCalledTimes(3);
  });
  it('dừng thì không hẹn lại, kể cả khi đang gửi dở', async () => {
    const { gui, xong } = giaLap();
    const v = vongGui(gui);
    await vi.advanceTimersByTimeAsync(1000);
    v.dung();
    xong();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(gui).toHaveBeenCalledTimes(1);
  });
});
