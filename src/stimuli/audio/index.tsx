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
          ref.current?.play();
          onNghe();
        }}
      >
        {het ? 'Đã hết lượt nghe' : `Nghe (${daNghe}/${toiDa || '∞'})`}
      </button>
    </div>
  );
}
