// Dọn hình trong Storage (anh/{uid}/…) không còn đề nào của giáo viên, không còn đề đóng băng (ca thi) nào trỏ tới:
// hình của đề nhập Word rồi bỏ ngang, đề đã xoá, ca đã xoá cùng lớp. Hình mới tải giữ GIU_ANH_MOI_MS (xuLy.ts).
// Đọc lỗi với một giáo viên thì bỏ qua giáo viên đó (không xoá gì), lần chạy sau làm lại.
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { getApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { BST } from '../../src/core/types/firestore';
import { db } from './nen';
import { anhRac, anhTrongChu } from './xuLy';

export const donAnh = onSchedule({ schedule: 'every day 02:30', timeZone: 'Asia/Ho_Chi_Minh', timeoutSeconds: 540, maxInstances: 1 }, async () => {
  const bayGio = Date.now();
  // Cùng kho với trang giáo viên (core/services/firebase.ts): {project}.firebasestorage.app.
  const kho = getStorage().bucket(`${getApp().options.projectId ?? process.env.GCLOUD_PROJECT}.firebasestorage.app`);
  const [ds] = await kho.getFiles({ prefix: 'anh/' });
  const theoGv = new Map<string, { ten: string; taoLuc: number }[]>();
  for (const f of ds) {
    const uid = f.name.split('/')[1];
    if (!uid) continue;
    theoGv.set(uid, [...(theoGv.get(uid) ?? []), { ten: f.name, taoLuc: Date.parse(String(f.metadata.timeCreated)) }]);
  }
  let daXoa = 0;
  for (const [uid, tep] of theoGv) {
    try {
      const [de, dong] = await Promise.all([
        db.collection(BST.giaoVien).doc(uid).collection(BST.de).get(),
        db.collection(BST.deDongBang).where('gvId', '==', uid).get(),
      ]);
      const dangDung = new Set([...de.docs, ...dong.docs].flatMap((s) => anhTrongChu(JSON.stringify(s.data()))));
      const rac = anhRac(tep, dangDung, bayGio);
      await Promise.all(rac.map((ten) => kho.file(ten).delete({ ignoreNotFound: true })));
      daXoa += rac.length;
    } catch (e) {
      logger.error('donAnh', { ma: (e as { code?: unknown }).code ?? 'loi' });
    }
  }
  logger.info('donAnh', { soTep: ds.length, daXoa });
});
