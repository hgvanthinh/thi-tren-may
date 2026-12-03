// Phía học sinh (ARCHITECTURE 8b): mã máy, ghi rời màn hình, chặn sao chép. Chỉ là rào chắn;
// bảo mật chính là đáp án không nằm trên máy học sinh.
import { useEffect, useRef } from 'react';

const KHOA_MAY = 'tm-ma-may';

/** Mã máy ngẫu nhiên, giữ trong trình duyệt để "một tên một máy". */
export function maMay(): string {
  let ma = localStorage.getItem(KHOA_MAY);
  if (!ma || !/^[0-9a-f-]{36}$/.test(ma)) {
    ma = crypto.randomUUID();
    localStorage.setItem(KHOA_MAY, ma);
  }
  return ma;
}

/** Gọi onRoi khi học sinh rời màn hình (đổi tab, đổi cửa sổ, thoát toàn màn hình); chặn bôi đen/sao chép/dán/chuột phải/in/F12. */
export function useChongGianLan(bat: boolean, onRoi: () => void) {
  const goi = useRef(onRoi);
  useEffect(() => {
    goi.current = onRoi;
  });
  useEffect(() => {
    if (!bat) return;
    let lanCuoi = 0;
    const roi = () => {
      // Một lần rời có thể bắn cả blur lẫn visibilitychange: gộp trong 1 giây.
      if (Date.now() - lanCuoi < 1000) return;
      lanCuoi = Date.now();
      goi.current();
    };
    const anTab = () => document.hidden && roi();
    const thoatToanMan = () => !document.fullscreenElement && roi();
    const chan = (e: Event) => {
      const o = e.target as HTMLElement | null;
      if (e.type === 'paste' || e.type === 'copy' || e.type === 'cut' || e.type === 'contextmenu' || (e.type === 'selectstart' && o?.tagName !== 'INPUT')) e.preventDefault();
    };
    const phim = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'f12' || ((e.ctrlKey || e.metaKey) && (k === 'u' || k === 'p' || k === 's' || (e.shiftKey && (k === 'i' || k === 'j' || k === 'c'))))) e.preventDefault();
    };
    const suKien = ['copy', 'cut', 'paste', 'contextmenu', 'selectstart'] as const;
    addEventListener('blur', roi);
    document.addEventListener('visibilitychange', anTab);
    document.addEventListener('fullscreenchange', thoatToanMan);
    document.addEventListener('keydown', phim, true);
    suKien.forEach((s) => document.addEventListener(s, chan, true));
    return () => {
      removeEventListener('blur', roi);
      document.removeEventListener('visibilitychange', anTab);
      document.removeEventListener('fullscreenchange', thoatToanMan);
      document.removeEventListener('keydown', phim, true);
      suKien.forEach((s) => document.removeEventListener(s, chan, true));
    };
  }, [bat]);
}
