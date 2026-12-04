// Kết nối Firebase phía GIÁO VIÊN (chỉ trang index.html nhập tệp này).
// Hai app:
//  - "thi": project Thi trên máy (Firestore, Functions, App Check, Auth bằng token do hàm dangNhapGvdm cấp);
//  - "gvdm": project Giáo viên Đổi mới, CHỈ dùng đăng nhập Google để lấy token chứng minh tài khoản GVĐM.
// Mọi giá trị ở đây là cấu hình công khai (giống mọi web Firebase); không có khoá bí mật nào ra trình duyệt.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, httpsCallable, type Functions } from 'firebase/functions';
import { VUNG_MAY_CHU } from '../constants/hangSo';
import { LoiApp } from '../utils/loi';

// Đọc từng biến qua import.meta.env.TÊN để Vite thay đúng biến đó (không đưa cả bộ biến vào gói JS).
const env = {
  VITE_GIA_LAP: import.meta.env.VITE_GIA_LAP,
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
  VITE_GVDM_API_KEY: import.meta.env.VITE_GVDM_API_KEY,
  VITE_GVDM_AUTH_DOMAIN: import.meta.env.VITE_GVDM_AUTH_DOMAIN,
  VITE_GVDM_PROJECT_ID: import.meta.env.VITE_GVDM_PROJECT_ID,
  VITE_RECAPTCHA_SITE_KEY: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
};
const GIA_LAP = env.VITE_GIA_LAP === '1';

export const daCauHinh = Boolean(env.VITE_FIREBASE_PROJECT_ID && env.VITE_GVDM_PROJECT_ID && (GIA_LAP || (env.VITE_FIREBASE_API_KEY && env.VITE_GVDM_API_KEY)));

const appThi: FirebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'gia-lap',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'demo-thi-tren-may',
  appId: env.VITE_FIREBASE_APP_ID,
});
const appGvdm: FirebaseApp = initializeApp(
  {
    apiKey: env.VITE_GVDM_API_KEY || 'gia-lap',
    authDomain: env.VITE_GVDM_AUTH_DOMAIN,
    projectId: env.VITE_GVDM_PROJECT_ID || 'giao-vien-doi-moi',
  },
  'gvdm',
);

// App Check (reCAPTCHA v3) cho project Thi trên máy: chặn script/bot gọi thẳng hàm của giáo viên.
// Chạy trên máy (dev): đặt VITE_APPCHECK_DEBUG_TOKEN rồi thêm token đó trong Firebase Console > App Check.
if (env.VITE_RECAPTCHA_SITE_KEY && !GIA_LAP) {
  // Mã debug chỉ có ở `npm run dev`: bản build bỏ hẳn khối này (import.meta.env.DEV = false), quet-goi kiểm lại.
  if (import.meta.env.DEV) {
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
  }
  initializeAppCheck(appThi, { provider: new ReCaptchaV3Provider(env.VITE_RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true });
}

export const authThi: Auth = getAuth(appThi);
export const authGvdm: Auth = getAuth(appGvdm);
export const db: Firestore = getFirestore(appThi);
const ham: Functions = getFunctions(appThi, VUNG_MAY_CHU);

if (GIA_LAP) {
  connectAuthEmulator(authThi, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectAuthEmulator(authGvdm, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(ham, '127.0.0.1', 5001);
}

/** Đổi lỗi Firebase thành mã ngắn của app (core/utils/loi.ts). */
export function doiLoi(e: unknown): LoiApp {
  if (e instanceof LoiApp) return e;
  const x = e as { code?: string; message?: string; details?: Record<string, unknown> };
  if (x?.message && /^[A-Z_]+$/.test(x.message)) return new LoiApp(x.message, x.details ?? {});
  const code = String(x?.code ?? '');
  if (/unavailable|network-request-failed/.test(code)) return new LoiApp('MAT_MANG');
  if (/permission-denied|not-found/.test(code)) return new LoiApp('KHONG_CO');
  if (/unauthenticated/.test(code)) return new LoiApp('CHUA_DANG_NHAP');
  return new LoiApp('LOI_MAY_CHU');
}

/** Gọi hàm của giáo viên (kèm token đăng nhập + App Check). */
export async function goiHam<V, R>(ten: string, duLieu: V): Promise<R> {
  try {
    return (await httpsCallable<V, R>(ham, ten)(duLieu)).data;
  } catch (e) {
    throw doiLoi(e);
  }
}
