// Nhận gói GVĐM gửi sang bằng postMessage. GVĐM mở /gv/?tu=gvdm ở tab mới (nút "Thi trên máy" ở trang Lớp học,
// Kho câu hỏi, Tạo câu hỏi AI), chờ trang này báo "san-sang" rồi mới gửi gói. Hai app khác project Firebase,
// nên dữ liệu chỉ đi qua trình duyệt của giáo viên: không máy chủ nào ở giữa.
// Chỉ nhận từ tab đã mở trang này (window.opener) có origin GVĐM; gói phải qua goiGvdmSchema. Lưu là việc của trang (có xác nhận).
import { useEffect, useState } from 'react';
import { goiGvdmSchema, type GoiGvdm } from './chuyenDoi';

const NGUON_GVDM = ['https://giaoviendoimoi.com', 'https://www.giaoviendoimoi.com'];

/** Origin được gửi gói. Khi chạy thử trên máy (vite dev) nhận thêm localhost để thử với GVĐM chạy dev. */
export function laNguonGvdm(origin: string, dev = import.meta.env.DEV): boolean {
  return NGUON_GVDM.includes(origin) || (dev && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin));
}

export interface GoiNhan {
  goi?: GoiGvdm;
  /** Gói tới nhưng sai khuôn (thường do hai app lệch phiên bản). */
  loi?: string;
  /** Giáo viên đã lưu hoặc bỏ qua: ẩn hộp nhận. */
  xong(): void;
}

export function useGoiTuGvdm(): GoiNhan {
  const [goi, setGoi] = useState<GoiGvdm>();
  const [loi, setLoi] = useState<string>();

  useEffect(() => {
    const ben = window.opener as Window | null;
    if (!ben || new URLSearchParams(location.search).get('tu') !== 'gvdm') return;
    const nghe = (e: MessageEvent) => {
      if (e.source !== ben || !laNguonGvdm(e.origin)) return;
      const d = e.data as { nguon?: string; loai?: string; goi?: unknown } | null;
      if (d?.nguon !== 'gvdm' || d.loai !== 'goi') return;
      removeEventListener('message', nghe);
      ben.postMessage({ nguon: 'thi-tren-may', loai: 'da-nhan' }, e.origin);
      // Bỏ ?tu=gvdm: tải lại trang không chờ gói nữa.
      history.replaceState(null, '', location.pathname + location.hash);
      const r = goiGvdmSchema.safeParse(d.goi);
      if (r.success) setGoi(r.data);
      else setLoi('Dữ liệu từ Giáo viên Đổi mới không đúng khuôn. Hãy tải lại trang Giáo viên Đổi mới rồi bấm gửi lại.');
    };
    addEventListener('message', nghe);
    // "san-sang" không mang dữ liệu nên gửi tới mọi origin; bên GVĐM tự kiểm origin của trang này.
    ben.postMessage({ nguon: 'thi-tren-may', loai: 'san-sang' }, '*');
    return () => removeEventListener('message', nghe);
  }, []);

  return {
    goi,
    loi,
    xong: () => {
      setGoi(undefined);
      setLoi(undefined);
    },
  };
}
