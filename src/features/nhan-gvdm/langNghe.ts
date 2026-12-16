// Nhận gói GVĐM gửi sang bằng postMessage. Hai app khác project Firebase, nên dữ liệu chỉ đi qua trình duyệt của
// giáo viên: không máy chủ nào ở giữa. Có hai đường:
//  1. GVĐM mở /?tu=gvdm ở tab mới (nút "Thi trên máy" ở Lớp học, Kho câu hỏi, Tạo câu hỏi AI, Tạo đề thi),
//     chờ trang này báo "san-sang" rồi mới gửi gói.
//  2. Trang này mở GVĐM bằng moGvdm() (nút "Lấy đề từ GVĐM"): tab GVĐM mang tên TEN_TAB_GVDM, nút gửi bên đó
//     gửi thẳng về tab này (window.opener của nó), không mở tab mới. Bản sao tên tab: GVĐM src/core/utils/thiTrenMay.ts.
// Chỉ nhận từ origin GVĐM; gói phải qua goiGvdmSchema. Lưu là việc của trang (có xác nhận).
import { useEffect, useState } from 'react';
import { goiGvdmSchema, type GoiGvdm } from './chuyenDoi';

const NGUON_GVDM = ['https://giaoviendoimoi.com', 'https://www.giaoviendoimoi.com'];

/** Địa chỉ GVĐM cho nút "Lấy đề từ GVĐM". Chạy thử với GVĐM dev: VITE_GVDM_URL=http://localhost:5173 */
const GVDM_URL = String(import.meta.env.VITE_GVDM_URL || 'https://giaoviendoimoi.com').replace(/\/+$/, '');
export const TEN_TAB_GVDM = 'gvdm-tu-thi';

/** Origin được gửi gói. Khi chạy thử trên máy (vite dev) nhận thêm localhost để thử với GVĐM chạy dev. */
export function laNguonGvdm(origin: string, dev = import.meta.env.DEV): boolean {
  return NGUON_GVDM.includes(origin) || (dev && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin));
}

/** Mở (hoặc đưa lên) tab GVĐM ở đường dẫn cho trước. Gọi đồng bộ trong onClick. false = bị chặn cửa sổ mới. */
export function moGvdm(duongDan: string): boolean {
  const w = window.open(GVDM_URL + duongDan, TEN_TAB_GVDM);
  if (!w) return false;
  w.focus();
  return true;
}

export interface GoiNhan {
  goi?: GoiGvdm;
  /** Gói tới nhưng sai khuôn (thường do hai app lệch phiên bản). */
  loi?: string;
  /** Tăng mỗi lần nhận gói: làm key cho hộp nhận (gói mới tới khi hộp đang mở thì dựng lại hộp). */
  lan: number;
  /** Giáo viên đã lưu hoặc bỏ qua: ẩn hộp nhận. */
  xong(): void;
}

export function useGoiTuGvdm(): GoiNhan {
  const [goi, setGoi] = useState<GoiGvdm>();
  const [loi, setLoi] = useState<string>();
  const [lan, setLan] = useState(0);

  useEffect(() => {
    const nghe = (e: MessageEvent) => {
      if (!laNguonGvdm(e.origin) || !e.source) return;
      const d = e.data as { nguon?: string; loai?: string; goi?: unknown } | null;
      if (d?.nguon !== 'gvdm' || d.loai !== 'goi') return;
      (e.source as Window).postMessage({ nguon: 'thi-tren-may', loai: 'da-nhan' }, e.origin);
      // Bỏ ?tu=gvdm: tải lại trang không chờ gói nữa.
      if (location.search) history.replaceState(null, '', location.pathname + location.hash);
      const r = goiGvdmSchema.safeParse(d.goi);
      if (r.success) {
        setGoi(r.data);
        setLoi(undefined);
        setLan((x) => x + 1);
      } else setLoi('Dữ liệu từ Giáo viên Đổi mới không đúng khuôn. Hãy tải lại trang Giáo viên Đổi mới rồi bấm gửi lại.');
    };
    addEventListener('message', nghe);
    // Đường 1: báo tab GVĐM đã mở trang này. "san-sang" không mang dữ liệu nên gửi tới mọi origin;
    // bên GVĐM tự kiểm origin của trang này.
    const ben = window.opener as Window | null;
    if (ben && new URLSearchParams(location.search).get('tu') === 'gvdm') {
      ben.postMessage({ nguon: 'thi-tren-may', loai: 'san-sang' }, '*');
    }
    return () => removeEventListener('message', nghe);
  }, []);

  return {
    goi,
    loi,
    lan,
    xong: () => {
      setGoi(undefined);
      setLoi(undefined);
    },
  };
}
