// Gọi Cloud Functions từ trang học sinh bằng fetch thuần theo giao thức "callable" của Firebase,
// để gói JS của học sinh không phải kéo Firebase SDK (máy phòng máy yếu, Chrome 109).
// Trang học sinh KHÔNG được nhập core/services/firebase.ts (scripts/quet-goi.mjs kiểm sau build).
import { VUNG_MAY_CHU } from '../constants/hangSo';
import { LoiApp } from '../utils/loi';

const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT_ID;
const GIA_LAP = import.meta.env.VITE_GIA_LAP === '1';

export const daCauHinhMayChu = Boolean(PROJECT);

const goc = GIA_LAP ? `http://127.0.0.1:5001/${PROJECT}/${VUNG_MAY_CHU}` : `https://${VUNG_MAY_CHU}-${PROJECT}.cloudfunctions.net`;

/** Lỗi máy chủ dạng {error: {message: MA, details}} → LoiApp(MA); lỗi mạng → LoiApp('MAT_MANG'). */
export async function goiHamHocSinh<T>(ten: string, duLieu: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${goc}/${ten}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: duLieu }),
    });
  } catch {
    throw new LoiApp('MAT_MANG');
  }
  let than: { result?: T; error?: { message?: string; details?: Record<string, unknown> } } = {};
  try {
    than = await res.json();
  } catch {
    // giữ rỗng
  }
  if (than.error || !res.ok) {
    const m = than.error?.message;
    throw new LoiApp(m && /^[A-Z_]+$/.test(m) ? m : res.status >= 500 || !res.status ? 'LOI_MAY_CHU' : 'DU_LIEU_SAI', than.error?.details ?? {});
  }
  return than.result as T;
}
