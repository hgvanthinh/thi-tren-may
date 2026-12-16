/// <reference types="vite/client" />
// Mọi biến VITE_* đều ra trình duyệt: chỉ đặt cấu hình công khai ở đây, KHÔNG bao giờ đặt khoá bí mật.
interface ImportMetaEnv {
  /** Project Firebase "Thi trên máy". */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  /** App Check (reCAPTCHA v3) của project Thi trên máy; bỏ trống = không bật. */
  readonly VITE_RECAPTCHA_SITE_KEY?: string;
  readonly VITE_APPCHECK_DEBUG_TOKEN?: string;
  /** 1 = dùng trình giả lập Firebase trên máy (npm run gia-lap). */
  readonly VITE_GIA_LAP?: string;
  /** Địa chỉ Giáo viên Đổi mới cho nút "Lấy đề từ GVĐM" (mặc định https://giaoviendoimoi.com). */
  readonly VITE_GVDM_URL?: string;
}
