// Ca thi phía giáo viên: đọc ca/bài làm của mình (Firestore), mọi việc ghi đi qua Cloud Functions.
// Theo dõi phòng thi bằng onSnapshot: Firestore chỉ tính 1 lượt đọc cho mỗi bài vừa đổi (ARCHITECTURE 7.5).
import { collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, doiLoi, goiHam } from '../../core/services/firebase';
import { BST, type BaiLamDoc, type CaThiDoc, type DeDongBangDoc } from '../../core/types/firestore';
import { HAM, type ChamCaVao, type KetThucCaVao, type MoCaRa, type MoCaVao, type MoKhoaVao, type ThemDapAnVao } from '../../core/types/api';
import type { LoiApp } from '../../core/utils/loi';
import { caDangMo } from './trangThai';

export type CaThi = CaThiDoc & { id: string };
export type BaiLam = BaiLamDoc & { id: string };

export async function dsCa(uid: string): Promise<CaThi[]> {
  try {
    const s = await getDocs(query(collection(db, BST.caThi), where('gvId', '==', uid), orderBy('taoLuc', 'desc'), limit(30)));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as CaThiDoc) }));
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Ca đang mở của giáo viên (để gắn chip trên thẻ lớp). Hai điều kiện bằng nhau: không cần chỉ mục ghép. */
export async function dsCaDangMo(uid: string): Promise<CaThi[]> {
  try {
    const s = await getDocs(query(collection(db, BST.caThi), where('gvId', '==', uid), where('trangThai', '==', 'mo')));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as CaThiDoc) })).filter((c) => caDangMo(c));
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Mọi ca của một lớp, cũ trước mới sau (xếp trên máy để không cần chỉ mục ghép). */
export async function dsCaCuaLop(uid: string, lopId: string): Promise<CaThi[]> {
  try {
    const s = await getDocs(query(collection(db, BST.caThi), where('gvId', '==', uid), where('lopId', '==', lopId)));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as CaThiDoc) })).sort((a, b) => a.taoLuc - b.taoLuc);
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Đọc một lần mọi bài làm của một ca. */
export async function dsBaiLam(uid: string, caId: string): Promise<BaiLam[]> {
  try {
    const s = await getDocs(query(collection(db, BST.baiLam), where('gvId', '==', uid), where('caId', '==', caId)));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as BaiLamDoc) }));
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Bản đề đóng băng của ca (bản học sinh, không đáp án). */
export async function layDeDongBang(snapId: string): Promise<DeDongBangDoc | null> {
  try {
    const s = await getDoc(doc(db, BST.deDongBang, snapId));
    return s.exists() ? (s.data() as DeDongBangDoc) : null;
  } catch (e) {
    throw doiLoi(e);
  }
}

export const moCa = (v: MoCaVao) => goiHam<MoCaVao, MoCaRa>(HAM.moCa, v);
export const ketThucCa = (caId: string) => goiHam<KetThucCaVao, { soBai: number }>(HAM.ketThucCa, { caId });
export const moKhoa = (baiId: string, doiMay: boolean) => goiHam<MoKhoaVao, { ok: boolean }>(HAM.moKhoa, { baiId, doiMay });
export const themDapAn = (caId: string, cauId: string, dapAn: string) => goiHam<ThemDapAnVao, { soBai: number }>(HAM.themDapAn, { caId, cauId, dapAn });
export const chamCa = (caId: string) => goiHam<ChamCaVao, { soBai: number }>(HAM.chamCa, { caId });

/** Nghe thay đổi của một ca. Trả hàm huỷ nghe. */
export function ngheCa(caId: string, onDoi: (ca: CaThi | null) => void, onLoi: (e: LoiApp) => void): () => void {
  return onSnapshot(
    doc(db, BST.caThi, caId),
    (s) => onDoi(s.exists() ? { id: s.id, ...(s.data() as CaThiDoc) } : null),
    (e) => onLoi(doiLoi(e)),
  );
}

/** Nghe mọi bài làm của một ca (truy vấn phải lọc gvId để khớp luật đọc). */
export function ngheBaiLam(uid: string, caId: string, onDoi: (ds: BaiLam[]) => void, onLoi: (e: LoiApp) => void): () => void {
  return onSnapshot(
    query(collection(db, BST.baiLam), where('gvId', '==', uid), where('caId', '==', caId)),
    (s) => onDoi(s.docs.map((d) => ({ id: d.id, ...(d.data() as BaiLamDoc) }))),
    (e) => onLoi(doiLoi(e)),
  );
}
