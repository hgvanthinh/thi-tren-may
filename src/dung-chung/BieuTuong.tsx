import type { ReactNode } from 'react';

// Biểu tượng nét (chép từ bản mẫu), dùng chung cho trang giáo viên và học sinh.
const NET: Record<string, string> = {
  doc: 'M6 3h8l5 5v13H6z M14 3v5h5M9 13h7M9 17h7',
  users: 'M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6 M16.5 14c2.6.2 4.5 2.2 4.5 5 M9 4.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4 M17 6.6a2.4 2.4 0 1 0 0 4.8a2.4 2.4 0 1 0 0-4.8',
  play: 'M8 5v14l11-7z',
  mon: 'M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8 20h8M12 16v4',
  chart: 'M5 20V11M11 20V5M17 20v-6M3 20h18',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 7v5l3 2',
  off: 'M2 8.5a15 15 0 0 1 20 0M9 15.5a5 5 0 0 1 6 0M3 3l18 18',
  flag: 'M5 21V4h11l-2 4 2 4H5',
  check: 'M5 12l5 5 9-10',
  sync: 'M20 11a8 8 0 0 0-14-4.5L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14 4.5l2-2M20 20v-4.5h-4.5',
  lock: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z M8 11V7a4 4 0 0 1 8 0v4',
  plus: 'M12 5v14M5 12h14',
};

export function BieuTuong({ ten }: { ten: keyof typeof NET | string }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      <path d={NET[ten] ?? ''} fill={ten === 'play' ? 'currentColor' : 'none'} />
    </svg>
  );
}

/** Thanh trên + dải màu nền như bản mẫu. */
export function ThanhTren({ phu, children }: { phu: string; children?: ReactNode }) {
  return (
    <>
      <div className="band" />
      <header className="top">
        <div className="logo">
          <BieuTuong ten="mon" />
        </div>
        <div className="brand">
          <b>Thi trên máy</b>
          <small>{phu}</small>
        </div>
        <div style={{ marginLeft: 'auto' }} className="row">
          {children}
        </div>
      </header>
    </>
  );
}
