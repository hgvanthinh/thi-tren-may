import { useRef } from 'react';
import type { NguLieuNghe } from './schema';

interface Props {
  nl: NguLieuNghe;
  daNghe: number;
  toiDa: number;
  onNghe(): void;
}

/** Nghe có giới hạn lượt; tệp được tải trước (preload) khi mở bài. */
export function HienThi({ nl, daNghe, toiDa, onNghe }: Props) {
  const ref = useRef<HTMLAudioElement>(null);
  const het = toiDa > 0 && daNghe >= toiDa;
  return (
    <div className="listen">
      <audio ref={ref} src={nl.url} preload="auto" />
      <button
        type="button"
        className="btn p"
        disabled={het}
        onClick={() => {
          const a = ref.current;
          // Đang phát thì bấm thêm không tính; chỉ trừ lượt khi phát được.
          if (!a || (!a.paused && !a.ended)) return;
          a.play()?.then(onNghe, () => {});
        }}
      >
        {het ? 'Đã hết lượt nghe' : `Nghe (${daNghe}/${toiDa || '∞'})`}
      </button>
    </div>
  );
}
