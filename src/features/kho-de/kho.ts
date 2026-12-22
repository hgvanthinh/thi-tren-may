// Đề của giáo viên: giaoVien/{uid}/de. Nguồn: đề mẫu (dữ liệu giả) hoặc bộ câu GVĐM gửi sang (features/nhan-gvdm).
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, updateDoc, type Timestamp } from 'firebase/firestore';
import { db, doiLoi } from '../../core/services/firebase';
import { BST } from '../../core/types/firestore';
import { DE_MAU } from '../../core/constants/deMau';
import { tenBanSao } from './tenDe';

/** Một câu trong đề gốc: phần chung (id, type, v, diem) cộng phần nguồn riêng của từng dạng câu (de, phuong_an, ...). */
export interface CauGoc {
  id: string;
  type: string;
  v?: number;
  diem: number;
  de: string;
  [truong: string]: unknown;
}
/** Ngữ liệu của một phần: đoạn đọc (text) hoặc bài nghe (url, ban_ghi). */
export interface NguLieuGoc {
  loai: string;
  text?: string;
  url?: string;
  ban_ghi?: string;
}
export interface NhomGoc {
  /** Tên phần trên đề giấy ("PHẦN TRẮC NGHIỆM"); không có thì trang đề tự đặt theo dạng câu. */
  ten?: string;
  ngu_lieu: NguLieuGoc | null;
  cau: CauGoc[];
}
/** Phần tiêu đề in đầu đề như đề giấy. Chỉ để trình bày: đóng băng đề (features/de-thi) bỏ qua. */
export interface TieuDeDe {
  truong: string;
  kyThi: string;
  mon: string;
  thoiGian: string;
  maDe: string;
}
export interface NoiDungDe {
  tieuDe?: TieuDeDe;
  nhom: NhomGoc[];
}
/** Nguồn đề, khớp luật Firestore (`nguon in ['mau', 'gvdm', 'word']`). */
export type NguonDe = 'mau' | 'gvdm' | 'word';

export interface DeCuaToi {
  id: string;
  ten: string;
  nguon: NguonDe;
  taoLuc: number;
  noiDung: NoiDungDe;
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

/** Phần tiêu đề của một đề (tên trường, kì kiểm tra…); đề đã xoá hoặc chưa có tiêu đề thì undefined. */
export async function layTieuDe(uid: string, deId: string): Promise<TieuDeDe | undefined> {
  try {
    const s = await getDoc(doc(cuaToi(uid), deId));
    return (s.get('noiDung') as NoiDungDe | undefined)?.tieuDe;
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

/** Tạo đề mới từ trang soạn đề. Nguồn 'word' (luật Firestore chỉ cho mau/gvdm/word): đề tự soạn kiểu văn bản. Trả mã đề. */
export async function taoDeSoan(uid: string, ten: string, noiDung: NoiDungDe): Promise<string> {
  try {
    return (await addDoc(cuaToi(uid), { ten, nguon: 'word', noiDung, taoLuc: serverTimestamp() })).id;
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Lưu tên và nội dung đề đang soạn. Ca đã mở không đổi: ca dùng bản đề đóng băng riêng. */
export async function luuDe(uid: string, deId: string, ten: string, noiDung: NoiDungDe): Promise<void> {
  try {
    await updateDoc(doc(cuaToi(uid), deId), { ten, noiDung });
  } catch (e) {
    throw doiLoi(e);
  }
}
