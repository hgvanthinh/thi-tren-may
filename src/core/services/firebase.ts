// Kết nối Firebase phía GIÁO VIÊN (chỉ trang index.html ở gốc nhập tệp này).
// Một app duy nhất: project Thi trên máy (Auth Google, Firestore, Functions, App Check).
// Mọi giá trị ở đây là cấu hình công khai (giống mọi web Firebase); không có khoá bí mật nào ra trình duyệt.
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator, httpsCallable, type Functions } from 'firebase/functions';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { VUNG_MAY_CHU } from '../constants/hangSo';
import { LoiApp, maTuCauLoi } from '../utils/loi';

// Đọc từng biến qua import.meta.env.TÊN để Vite thay đúng biến đó (không đưa cả bộ biến vào gói JS).
const env = {
  VITE_GIA_LAP: import.meta.env.VITE_GIA_LAP,
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
  VITE_RECAPTCHA_SITE_KEY: import.meta.env.VITE_RECAPTCHA_SITE_KEY,
};
const GIA_LAP = env.VITE_GIA_LAP === '1';

export const daCauHinh = Boolean(env.VITE_FIREBASE_PROJECT_ID && (GIA_LAP || env.VITE_FIREBASE_API_KEY));

const projectId = env.VITE_FIREBASE_PROJECT_ID || 'demo-thi-tren-may';
const appThi: FirebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || 'gia-lap',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId,
  appId: env.VITE_FIREBASE_APP_ID,
  // Kho ảnh mặc định của project (hình trong đề); tên theo project nên không cần thêm biến môi trường.
  storageBucket: `${projectId}.firebasestorage.app`,
});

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
export const db: Firestore = getFirestore(appThi);
const ham: Functions = getFunctions(appThi, VUNG_MAY_CHU);
export const khoAnh: FirebaseStorage = getStorage(appThi);

if (GIA_LAP) {
  connectAuthEmulator(authThi, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectFunctionsEmulator(ham, '127.0.0.1', 5001);
  connectStorageEmulator(khoAnh, '127.0.0.1', 9199);
}

/** Đổi lỗi Firebase thành mã ngắn của app (core/utils/loi.ts). */
export function doiLoi(e: unknown): LoiApp {
  if (e instanceof LoiApp) return e;
  const x = e as { code?: string; message?: string; details?: Record<string, unknown> };
  const ma = maTuCauLoi(x?.message);
  if (ma) return new LoiApp(ma, x.details ?? {});
  const code = String(x?.code ?? '');
  // Ghi mã lỗi gốc ra Console (F12) để tìm nguyên nhân; chỉ mã + câu lỗi của Firebase, không có dữ liệu người dùng.
  console.warn('[firebase]', code || '(không mã)', x?.message ?? '', (e as { customData?: unknown })?.customData ?? '', e);
  if (/unauthorized-domain/.test(code)) return new LoiApp('TEN_MIEN_CHUA_PHEP');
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
