// Đề của giáo viên: giaoVien/{uid}/de. Nguồn: đề mẫu (dữ liệu giả) hoặc bộ câu GVĐM gửi sang (features/nhan-gvdm).
import { addDoc, collection, getDocs, orderBy, query, serverTimestamp, type Timestamp } from 'firebase/firestore';
import { db, doiLoi } from '../../core/services/firebase';
import { BST } from '../../core/types/firestore';
import { DE_MAU } from '../../core/constants/deMau';

export interface CauGoc {
  id: string;
  type: string;
  diem: number;
  de: string;
}
export interface DeCuaToi {
  id: string;
  ten: string;
  taoLuc: number;
  noiDung: { nhom: { ngu_lieu: { loai: string; text?: string } | null; cau: CauGoc[] }[] };
}

const cuaToi = (uid: string) => collection(db, BST.giaoVien, uid, BST.de);

export async function dsDe(uid: string): Promise<DeCuaToi[]> {
  try {
    const s = await getDocs(query(cuaToi(uid), orderBy('taoLuc', 'desc')));
    return s.docs.map((d) => ({
      id: d.id,
      ten: String(d.get('ten')),
      taoLuc: (d.get('taoLuc') as Timestamp | null)?.toMillis() ?? Date.now(),
      noiDung: d.get('noiDung'),
    }));
  } catch (e) {
    throw doiLoi(e);
  }
}

export async function taoDeMau(uid: string): Promise<void> {
  try {
    await addDoc(cuaToi(uid), { ten: DE_MAU.ten, nguon: 'mau', noiDung: DE_MAU.noi_dung, taoLuc: serverTimestamp() });
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Lưu đề nhận từ GVĐM; `noiDung` đã chuyển qua phần import của từng dạng câu (nhan-gvdm/chuyenDe). */
export async function taoDeGvdm(uid: string, ten: string, noiDung: object): Promise<void> {
  try {
    await addDoc(cuaToi(uid), { ten, nguon: 'gvdm', noiDung, taoLuc: serverTimestamp() });
  } catch (e) {
    throw doiLoi(e);
  }
}
