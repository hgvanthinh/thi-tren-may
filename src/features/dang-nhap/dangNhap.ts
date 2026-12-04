// Đăng nhập giáo viên bằng Google qua Firebase Auth của chính project Thi trên máy, gom một chỗ (FR-010).
// Tên hiển thị lấy từ tài khoản Google; email chỉ nằm trong Firebase Auth (chủ project quản lý), không chép vào Firestore.
import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { authThi, doiLoi } from '../../core/services/firebase';
import { LoiApp } from '../../core/utils/loi';

export interface GiaoVien {
  id: string;
  ten: string;
}

export async function dangNhapGoogle(): Promise<void> {
  const nhaCungCap = new GoogleAuthProvider();
  nhaCungCap.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(authThi, nhaCungCap);
  } catch (e) {
    if (/popup-closed|cancelled-popup|popup-blocked|user-cancelled/.test(String((e as { code?: string }).code))) throw new LoiApp('DANG_NHAP_HUY');
    throw doiLoi(e);
  }
}

export async function dangXuat(): Promise<void> {
  await signOut(authThi);
}

/** Giáo viên đang đăng nhập; `undefined` khi đang kiểm phiên. */
export function useGiaoVien(): GiaoVien | null | undefined {
  const [gv, setGv] = useState<GiaoVien | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(authThi, (u) => setGv(u ? { id: u.uid, ten: u.displayName || 'Giáo viên' } : null)), []);
  return gv;
}
