// Lớp và học sinh của giáo viên: giaoVien/{uid}/lop/{lopId}/hocSinh. Chỉ 4 trường dữ liệu học sinh (constitution IV).
import { collection, doc, getDocs, orderBy, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, doiLoi, goiHam } from '../../core/services/firebase';
import { BST, type HocSinhDoc } from '../../core/types/firestore';
import { HAM, type XoaLopRa, type XoaLopVao } from '../../core/types/api';
import { LoiApp } from '../../core/utils/loi';
import { sinhMaCaNhan, type KetQuaDoc, type KetQuaSua } from './danhSach';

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

/** Số thao tác ghi một lần sửa lớp (1 lớp + mỗi em sửa/xoá/thêm); Firestore cho tối đa 500. */
export const soThaoTacSua = (kq: Pick<KetQuaSua, 'capNhat' | 'xoa' | 'them'>) => 1 + kq.capNhat.length + kq.xoa.length + kq.them.length;

/** Sửa tên lớp, năm học và danh sách học sinh (sửa họ tên/SBD, xoá, thêm), trong MỘT lần ghi. */
export async function suaLop(uid: string, lopId: string, ten: string, namHoc: string, kq: Pick<KetQuaSua, 'capNhat' | 'xoa' | 'them' | 'soHs'>): Promise<void> {
  if (kq.soHs > LOP_TOI_DA || soThaoTacSua(kq) > 500) throw new LoiApp('DU_LIEU_SAI');
  const lopRef = doc(dsLopRef(uid), lopId);
  const hsRef = collection(lopRef, BST.hocSinh);
  const lo = writeBatch(db);
  lo.update(lopRef, { ten, namHoc, soHs: kq.soHs });
  for (const { id, ...doi } of kq.capNhat) lo.update(doc(hsRef, id), doi);
  for (const id of kq.xoa) lo.delete(doc(hsRef, id));
  const ma = sinhMaCaNhan(kq.them.length);
  kq.them.forEach((h, i) => {
    const hs: HocSinhDoc = { maHs: h.ma_hs, hoTen: h.ho_ten, maCaNhan: ma[i] };
    lo.set(doc(hsRef), hs);
  });
  try {
    await lo.commit();
  } catch (e) {
    throw doiLoi(e);
  }
}

/** Xoá lớp cùng học sinh và mọi ca thi, bài làm của lớp (hàm máy chủ xoaLop). Lớp còn ca đang mở thì báo CA_DANG_MO. */
export const xoaLop = (lopId: string) => goiHam<XoaLopVao, XoaLopRa>(HAM.xoaLop, { lopId });

export async function dsHocSinh(uid: string, lopId: string): Promise<HocSinh[]> {
  try {
    const s = await getDocs(collection(db, BST.giaoVien, uid, BST.lop, lopId, BST.hocSinh));
    return s.docs.map((d) => ({ id: d.id, ...(d.data() as HocSinhDoc) })).sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi'));
  } catch (e) {
    throw doiLoi(e);
  }
}
