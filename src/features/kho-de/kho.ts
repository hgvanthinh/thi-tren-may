// Đề của giáo viên: giaoVien/{uid}/de. Nguồn: đề mẫu (dữ liệu giả) hoặc bộ câu GVĐM gửi sang (features/nhan-gvdm).
import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore';
import { db, doiLoi } from '../../core/services/firebase';
import { BST } from '../../core/types/firestore';
import { DE_MAU } from '../../core/constants/deMau';
import { tenBanSao } from './tenDe';

export interface CauGoc {
  id: string;
  type: string;
  diem: number;
  de: string;
}
/** Nguồn đề, khớp luật Firestore (`nguon in ['mau', 'gvdm', 'word']`). */
export type NguonDe = 'mau' | 'gvdm' | 'word';

export interface DeCuaToi {
  id: string;
  ten: string;
  nguon: NguonDe;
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
      nguon: d.get('nguon') as NguonDe,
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

export async function doiTenDe(uid: string, deId: string, ten: string): Promise<void> {
  try {
    await updateDoc(doc(cuaToi(uid), deId), { ten });
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Chép nội dung sang đề mới tên "… (bản sao)"; giữ nguồn của đề gốc. */
export async function nhanBanDe(uid: string, de: DeCuaToi, dsTen: string[]): Promise<void> {
  try {
    await addDoc(cuaToi(uid), { ten: tenBanSao(de.ten, dsTen), nguon: de.nguon, noiDung: de.noiDung, taoLuc: serverTimestamp() });
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Ca đã mở từ đề này không ảnh hưởng: ca dùng bản đề đóng băng riêng. */
export async function xoaDe(uid: string, deId: string): Promise<void> {
  try {
    await deleteDoc(doc(cuaToi(uid), deId));
  } catch (e) {
    throw doiLoi(e);
  }
}
