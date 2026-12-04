// Đăng nhập giáo viên bằng tài khoản Giáo viên Đổi mới (Google), gom một chỗ (FR-010).
// 1) Đăng nhập Google vào project GVĐM → lấy ID token (chứng minh "đây là giáo viên GVĐM, uid X").
// 2) Hàm dangNhapGvdm kiểm token đó ở máy chủ rồi cấp token cho project Thi trên máy với cùng uid X.
// 3) Đăng nhập project Thi trên máy bằng token đó; thoát phiên GVĐM trong app này (không cần giữ).
import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithCustomToken, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { authGvdm, authThi, db, doiLoi, goiHam } from '../../core/services/firebase';
import { BST } from '../../core/types/firestore';
import { HAM, type DangNhapGvdmRa, type DangNhapGvdmVao } from '../../core/types/api';
import { LoiApp } from '../../core/utils/loi';

export interface GiaoVien {
  id: string;
  ten: string;
}

export async function dangNhapGoogle(): Promise<void> {
  let idToken: string;
  try {
    const kq = await signInWithPopup(authGvdm, new GoogleAuthProvider());
    idToken = await kq.user.getIdToken();
  } catch (e) {
    if (/popup-closed|cancelled-popup|popup-blocked|user-cancelled/.test(String((e as { code?: string }).code))) throw new LoiApp('DANG_NHAP_HUY');
    throw doiLoi(e);
  }
  const { token } = await goiHam<DangNhapGvdmVao, DangNhapGvdmRa>(HAM.dangNhapGvdm, { idToken });
  try {
    await signInWithCustomToken(authThi, token);
  } catch (e) {
    throw doiLoi(e);
  } finally {
    await signOut(authGvdm).catch(() => undefined);
  }
}

export async function dangXuat(): Promise<void> {
  await signOut(authThi);
}

/** Giáo viên đang đăng nhập; `undefined` khi đang kiểm phiên. */
export function useGiaoVien(): GiaoVien | null | undefined {
  const [gv, setGv] = useState<GiaoVien | null | undefined>(undefined);
  useEffect(
    () =>
      onAuthStateChanged(authThi, async (u) => {
        if (!u) return setGv(null);
        let ten = 'Giáo viên';
        try {
          ten = String((await getDoc(doc(db, BST.giaoVien, u.uid))).get('ten') ?? ten);
        } catch {
          // Tên chỉ để hiển thị: lỗi mạng thì dùng tên mặc định.
        }
        setGv({ id: u.uid, ten });
      }),
    [],
  );
  return gv;
}
