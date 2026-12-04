// Ba lệnh nóng của học sinh (ARCHITECTURE 7.2–7.4). Học sinh không có tài khoản: vào phòng bằng mã phòng +
// mã cá nhân, nhận vé ký số; lưu/nộp phải kèm vé. Không có App Check ở đây (máy phòng máy có thể chặn reCAPTCHA).
import { onCall, type CallableOptions } from 'firebase-functions/v2/https';
import type { Transaction } from 'firebase-admin/firestore';
import { BST, type BaiLamDoc, type CaThiDoc, type HocSinhDoc, type PhongDoc } from '../../src/core/types/firestore';
import type { BienNhan, DanhSachPhong, KetQuaLuu, KetQuaVao, LuuBaiVao, NopBaiVao, VaoDsVao, VaoPhongVao } from '../../src/core/types/api';
import { GIU_DS_PHONG_GIAY, VE_THEM_GIO } from '../../src/core/constants/hangSo';
import { db, KHOA_KY_VE, bocLoi, ghiSuKien, layDapAn, layDeDongBang, maNgauNhien, hatGiongNgauNhien } from './nen';
import { kiemVe, kyVe } from './ve';
import { LoiNghiepVu } from './loi';
import { AN_HAN_MS, baiMoi, dsPhong, kiemCaMo, laMa, xuLyLuu, xuLyNop, xuLyVao } from './xuLy';

/** Hàm nóng: 1 CPU để một phiên bản nhận nhiều yêu cầu cùng lúc; trần phiên bản cao hơn mặc định. */
const NONG: CallableOptions = { secrets: [KHOA_KY_VE], cpu: 1, memory: '512MiB', concurrency: 80, maxInstances: 30 };

const baiRef = (baiId: string) => db.collection(BST.baiLam).doc(baiId);
const giayBayGio = () => Math.floor(Date.now() / 1000);

// ---------- vaoPhong ----------

const giuDs = new Map<string, { het: number; kq: DanhSachPhong }>();

async function layDs(maPhong: string): Promise<DanhSachPhong> {
  const giu = giuDs.get(maPhong);
  if (giu && giu.het > Date.now()) return giu.kq;
  const phong = await db.collection(BST.phong).doc(maPhong).get();
  if (!phong.exists) throw new LoiNghiepVu('PHONG_KHONG_CO');
  const { caId } = phong.data() as PhongDoc;
  const ca = kiemCaMo((await db.collection(BST.caThi).doc(caId).get()).data() as CaThiDoc | undefined, Date.now());
  // Chỉ lấy họ tên: mã HS và mã cá nhân không bao giờ rời máy chủ ở bước này.
  const [hs, bai] = await Promise.all([
    db.collection(BST.giaoVien).doc(ca.gvId).collection(BST.lop).doc(ca.lopId).collection(BST.hocSinh).select('hoTen').get(),
    db.collection(BST.baiLam).where('caId', '==', caId).select('hsId', 'may', 'trangThai').get(),
  ]);
  const kq = dsPhong(
    ca,
    hs.docs.map((d) => ({ id: d.id, hoTen: String(d.get('hoTen')) })),
    bai.docs.map((d) => d.data() as Pick<BaiLamDoc, 'hsId' | 'may' | 'trangThai'>),
  );
  if (giuDs.size > 2000) giuDs.clear();
  giuDs.set(maPhong, { het: Date.now() + GIU_DS_PHONG_GIAY * 1000, kq });
  return kq;
}

async function vao(maPhong: string, v: Partial<VaoPhongVao>): Promise<KetQuaVao> {
  const maCaNhan = String(v.maCaNhan ?? '');
  const may = String(v.may ?? '');
  if (!laMa(v.hocSinh) || !/^[0-9a-f-]{36}$/.test(may) || !/^[0-9]{4}$/.test(maCaNhan)) throw new LoiNghiepVu('DU_LIEU_SAI');
  const hsId = v.hocSinh;

  const kq = await db.runTransaction(async (tx) => {
    const bayGio = Date.now();
    const phong = await tx.get(db.collection(BST.phong).doc(maPhong));
    if (!phong.exists) throw new LoiNghiepVu('PHONG_KHONG_CO');
    const { caId } = phong.data() as PhongDoc;
    // Đọc ca trong giao dịch: "Kết thúc ca" ghi vào tài liệu ca nên hai việc không xen nhau.
    const ca = kiemCaMo((await tx.get(db.collection(BST.caThi).doc(caId))).data() as CaThiDoc | undefined, bayGio);
    const hsSnap = await tx.get(db.collection(BST.giaoVien).doc(ca.gvId).collection(BST.lop).doc(ca.lopId).collection(BST.hocSinh).doc(hsId));
    if (!hsSnap.exists) throw new LoiNghiepVu('DU_LIEU_SAI');
    const hs = hsSnap.data() as HocSinhDoc;
    const ref = baiRef(`${caId}_${hsId}`);
    const s = await tx.get(ref);
    const truoc = s.exists ? (s.data() as BaiLamDoc) : baiMoi(caId, hsId, ca, hs, hatGiongNgauNhien());
    const x = xuLyVao(truoc, hs, maCaNhan, may, bayGio);
    const sau = { ...truoc, ...x.capNhat };
    if (!s.exists) tx.create(ref, sau);
    else if (x.capNhat) tx.update(ref, x.capNhat);
    ghiSuKien(tx, ref, caId, ca.gvId, x.suKien, bayGio);
    // Lỗi có ghi (đếm sai mã) vẫn phải lưu: trả lỗi ra ngoài giao dịch thay vì ném.
    return x.loi ? { loi: x.loi } : { bai: sau, ca, baiId: ref.id };
  });
  giuDs.delete(maPhong);
  if ('loi' in kq) throw kq.loi;

  const { bai, ca, baiId } = kq;
  const de = await layDeDongBang(bai.snapId);
  const ve = kyVe(
    { baiId, hetHan: Math.floor((bai.hanNop + AN_HAN_MS) / 1000) + VE_THEM_GIO * 3600, may, theVe: bai.theVe },
    KHOA_KY_VE.value(),
  );
  return {
    ve, baiId, hanNop: bai.hanNop, gioMayChu: Date.now(), hatGiong: bai.hatGiong,
    maBam: de.maBam, de: v.maBam === de.maBam ? undefined : de.banHs,
    baiLam: bai.baiLam, rev: bai.rev, caiDat: ca.caiDat, hoTen: bai.hoTen, maPhong,
  };
}

export const vaoPhong = onCall(NONG, (req) =>
  bocLoi('vaoPhong', async () => {
    const v = (req.data ?? {}) as Partial<VaoDsVao | VaoPhongVao>;
    const maPhong = String(v.maPhong ?? '');
    if (!/^[0-9]{6}$/.test(maPhong)) throw new LoiNghiepVu('PHONG_KHONG_CO');
    if (v.buoc === 'ds') return layDs(maPhong);
    if (v.buoc === 'vao') return vao(maPhong, v);
    throw new LoiNghiepVu('DU_LIEU_SAI');
  }),
);

// ---------- luuBai / nopBai ----------

/** Đọc bài theo vé trong giao dịch, kiểm máy + đời vé trên chính tài liệu bài. */
async function docTheoVe(tx: Transaction, ve: unknown) {
  const nd = kiemVe(ve, KHOA_KY_VE.value(), giayBayGio());
  const ref = baiRef(nd.baiId);
  const bai = (await tx.get(ref)).data() as BaiLamDoc | undefined;
  if (!bai || bai.may !== nd.may || bai.theVe !== nd.theVe) throw new LoiNghiepVu('MAY_KHAC');
  return { ref, bai };
}

export const luuBai = onCall(NONG, (req) =>
  bocLoi('luuBai', async (): Promise<KetQuaLuu> => {
    const v = (req.data ?? {}) as Partial<LuuBaiVao>;
    return db.runTransaction(async (tx) => {
      const { ref, bai } = await docTheoVe(tx, v.ve);
      const de = await layDeDongBang(bai.snapId);
      const bayGio = Date.now();
      const x = xuLyLuu(bai, { rev: v.rev, doi: v.doi, suViec: v.suViec }, de.dsCau, bayGio);
      if (x.capNhat) tx.update(ref, x.capNhat);
      ghiSuKien(tx, ref, bai.caId, bai.gvId, x.suKien, bayGio);
      return x.ra;
    });
  }),
);

export const nopBai = onCall(NONG, (req) =>
  bocLoi('nopBai', async (): Promise<BienNhan> => {
    const v = (req.data ?? {}) as Partial<NopBaiVao>;
    return db.runTransaction(async (tx) => {
      const { ref, bai } = await docTheoVe(tx, v.ve);
      const ca = (await tx.get(db.collection(BST.caThi).doc(bai.caId))).data() as CaThiDoc;
      const [de, dapAn] = await Promise.all([layDeDongBang(bai.snapId), layDapAn(bai.snapId)]);
      const bayGio = Date.now();
      const x = xuLyNop(
        bai, { rev: v.rev, doi: v.doi }, { maPhong: ca.maPhong, choXemDiem: ca.caiDat.choXemDiem }, de.dsCau,
        { banDapAn: dapAn.banDapAn, chapNhan: ca.chapNhan ?? {} }, bayGio, maNgauNhien,
      );
      if (x.capNhat) tx.update(ref, x.capNhat);
      return x.ra;
    });
  }),
);
