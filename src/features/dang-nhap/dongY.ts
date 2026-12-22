// Đồng ý điều khoản: hàm máy chủ ghi bằng chứng (phiên bản + giờ máy chủ); trang chỉ đọc lại để biết đã đồng ý bản hiện hành chưa.
// Ô "Tôi đồng ý" trên màn đăng nhập tích trước khi có tài khoản, nên ghi tạm vào sessionStorage rồi gửi ngay sau khi đăng nhập.
import { useCallback, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db, goiHam } from '../../core/services/firebase';
import { BST, type GiaoVienDoc } from '../../core/types/firestore';
import { HAM, type DongYVao } from '../../core/types/api';
import { PHIEN_BAN_DIEU_KHOAN } from '../../core/constants/dieuKhoan';

const KHOA_CHO = 'dongYDieuKhoanCho';

/** Tài liệu giáo viên đã có đồng ý ở phiên bản hiện hành chưa. */
export const daDongYBanHienHanh = (d: GiaoVienDoc | undefined) => (d?.dongY?.phienBan ?? 0) >= PHIEN_BAN_DIEU_KHOAN;

/** Gọi khi giáo viên tích ô đồng ý trên màn đăng nhập (chưa có tài khoản để ghi). */
export const ghiNhoDongYTruocDangNhap = () => sessionStorage.setItem(KHOA_CHO, String(PHIEN_BAN_DIEU_KHOAN));

export async function dongYDieuKhoan(): Promise<void> {
  await goiHam<DongYVao, { ok: boolean }>(HAM.dongYDieuKhoan, { phienBan: PHIEN_BAN_DIEU_KHOAN });
  sessionStorage.removeItem(KHOA_CHO);
}

/**
 * `undefined` khi đang kiểm; `true` khi đã đồng ý bản hiện hành (hoặc vừa tích ô trên màn đăng nhập và đã gửi xong).
 * `loi`: gửi tự động sau đăng nhập không được, màn đồng ý hiện ra để giáo viên bấm lại.
 */
export function useDongY(gvId: string): { daDongY: boolean | undefined; loi: unknown; dongY: () => Promise<void> } {
  const [daDongY, setDaDongY] = useState<boolean | undefined>(undefined);
  const [loi, setLoi] = useState<unknown>(null);
  const dongY = useCallback(async () => {
    await dongYDieuKhoan();
    setDaDongY(true);
  }, []);
  useEffect(() => {
    let bo = false;
    (async () => {
      try {
        const d = (await getDoc(doc(db, BST.giaoVien, gvId))).data() as GiaoVienDoc | undefined;
        if (daDongYBanHienHanh(d)) return !bo && setDaDongY(true);
        if (sessionStorage.getItem(KHOA_CHO) === String(PHIEN_BAN_DIEU_KHOAN)) {
          await dongYDieuKhoan();
          return !bo && setDaDongY(true);
        }
      } catch (e) {
        if (!bo) setLoi(e);
      }
      if (!bo) setDaDongY(false);
    })();
    return () => {
      bo = true;
    };
  }, [gvId]);
  return { daDongY, loi, dongY };
}
