// Lớp và học sinh của giáo viên: giaoVien/{uid}/lop/{lopId}/hocSinh. Chỉ 4 trường dữ liệu học sinh (constitution IV).
import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { db, doiLoi } from '../../core/services/firebase';
import { BST, type HocSinhDoc } from '../../core/types/firestore';
import { LoiApp } from '../../core/utils/loi';
import { sinhMaCaNhan, type KetQuaDoc } from './danhSach';

export interface Lop {
  id: string;
  ten: string;
  namHoc: string;
  soHs: number;
}
export interface HocSinh extends HocSinhDoc {
  id: string;
}

/** Một lần ghi của Firestore tối đa 500 thao tác: 1 lớp + 499 học sinh. */
export const LOP_TOI_DA = 499;

const dsLopRef = (uid: string) => collection(db, BST.giaoVien, uid, BST.lop);

export async function dsLop(uid: string): Promise<Lop[]> {
  try {
    const s = await getDocs(query(dsLopRef(uid), orderBy('taoLuc', 'desc')));
    return s.docs.map((d) => ({ id: d.id, ten: String(d.get('ten')), namHoc: String(d.get('namHoc')), soHs: Number(d.get('soHs') ?? 0) }));
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Lưu lớp và học sinh trong MỘT lần ghi: không bao giờ có lớp lưu nửa vời. */
export async function taoLop(uid: string, ten: string, namHoc: string, docDs: KetQuaDoc): Promise<void> {
  const n = docDs.hocSinh.length;
  if (n === 0 || n > LOP_TOI_DA) throw new LoiApp('DU_LIEU_SAI');
  const ma = sinhMaCaNhan(n);
  const lopRef = doc(dsLopRef(uid));
  const lo = writeBatch(db);
  lo.set(lopRef, { ten, namHoc, soHs: n, taoLuc: serverTimestamp() });
  docDs.hocSinh.forEach((h, i) => {
    const hs: HocSinhDoc = { maHs: h.ma_hs, hoTen: h.ho_ten, maCaNhan: ma[i] };
    lo.set(doc(collection(lopRef, BST.hocSinh)), hs);
  });
  try {
    await lo.commit();
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Xoá lớp và học sinh trong MỘT lần ghi. Lớp đã có ca thi thì không xoá: trang Kết quả, Theo dõi của ca đọc học sinh từ lớp. */
export async function xoaLop(uid: string, lopId: string): Promise<void> {
  try {
    const ca = await getDocs(query(collection(db, BST.caThi), where('gvId', '==', uid), where('lopId', '==', lopId), limit(1)));
    if (!ca.empty) throw new LoiApp('LOP_DA_THI');
    const lopRef = doc(dsLopRef(uid), lopId);
    const hs = await getDocs(collection(lopRef, BST.hocSinh));
    const lo = writeBatch(db);
    hs.docs.forEach((d) => lo.delete(d.ref));
    lo.delete(lopRef);
    await lo.commit();
  } catch (e) {
    throw doiLoi(e);
  }
}

export async function dsHocSinh(uid: string, lopId: string): Promise<HocSinh[]> {
  try {
    const s = await getDocs(collection(db, BST.giaoVien, uid, BST.lop, lopId, BST.hocSinh));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as HocSinhDoc) })).sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi'));
  } catch (e) {
    throw doiLoi(e);
  }
}
