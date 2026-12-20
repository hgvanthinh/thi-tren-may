// Ba lệnh nóng của học sinh (ARCHITECTURE 7.2–7.4). Học sinh không có tài khoản: vào phòng bằng mã phòng +
// số báo danh (máy đầu tiên vào giữ tên), nhận vé ký số; lưu/nộp phải kèm vé. Không có App Check ở đây (máy phòng máy có thể chặn reCAPTCHA).
import { onCall, type CallableOptions } from 'firebase-functions/v2/https';
import type { Transaction } from 'firebase-admin/firestore';
import { BST, type BaiLamDoc, type CaThiDoc, type HocSinhDoc, type PhongDoc } from '../../src/core/types/firestore';
import type { BienNhan, KetQuaLuu, KetQuaSbd, KetQuaVao, LuuBaiVao, NopBaiVao, ThongTinPhong, VaoPhongTinVao, VaoPhongVao, VaoSbdVao } from '../../src/core/types/api';
import { VE_THEM_GIO } from '../../src/core/constants/hangSo';
import { db, KHOA_KY_VE, bocLoi, ghiSuKien, layDapAn, layDeDongBang, maNgauNhien, hatGiongNgauNhien } from './nen';
import { kiemVe, kyVe } from './ve';
import { LoiNghiepVu } from './loi';
import { AN_HAN_MS, baiMoi, kiemCaMo, ketQuaSbd, laMa, thongTinPhong, xuLyLuu, xuLyNop, xuLyVao } from './xuLy';

/** Hàm nóng: 1 CPU để một phiên bản nhận nhiều yêu cầu cùng lúc; trần phiên bản cao hơn mặc định. */
const NONG: CallableOptions = { secrets: [KHOA_KY_VE], cpu: 1, memory: '512MiB', concurrency: 80, maxInstances: 30 };

const baiRef = (baiId: string) => db.collection(BST.baiLam).doc(baiId);
const giayBayGio = () => Math.floor(Date.now() / 1000);

// ---------- vaoPhong ----------

const lopRef = (ca: CaThiDoc) => db.collection(BST.giaoVien).doc(ca.gvId).collection(BST.lop).doc(ca.lopId);
/** Số báo danh = maHs, duy nhất trong lớp (kiểm khi tạo lớp). */
const timHs = (ca: CaThiDoc, sbd: string) => lopRef(ca).collection(BST.hocSinh).where('maHs', '==', sbd).limit(1);

/** Ca đang mở của mã phòng (đọc ngoài giao dịch, cho hai bước chỉ đọc). */
async function caCuaPhong(maPhong: string): Promise<{ caId: string; ca: CaThiDoc }> {
  const phong = await db.collection(BST.phong).doc(maPhong).get();
  if (!phong.exists) throw new LoiNghiepVu('PHONG_KHONG_CO');
  const { caId } = phong.data() as PhongDoc;
  return { caId, ca: kiemCaMo((await db.collection(BST.caThi).doc(caId).get()).data() as CaThiDoc | undefined, Date.now()) };
}

/** Bước 0: mã phòng → lớp, bài thi, giờ bắt đầu, để học sinh biết mình vào đúng phòng. */
const layThongTinPhong = async (maPhong: string): Promise<ThongTinPhong> => thongTinPhong((await caCuaPhong(maPhong)).ca);

/** Bước 1: số báo danh → họ tên để học sinh xác nhận. Chỉ lộ đúng một tên cho người có mã phòng. */
async function layHoTen(maPhong: string, sbd: string): Promise<KetQuaSbd> {
  if (!laMa(sbd)) throw new LoiNghiepVu('SBD_KHONG_CO');
  const { caId, ca } = await caCuaPhong(maPhong);
  const hs = (await timHs(ca, sbd).get()).docs[0];
  if (!hs) throw new LoiNghiepVu('SBD_KHONG_CO');
  const bai = await baiRef(`${caId}_${hs.id}`).get();
  return ketQuaSbd(ca, String(hs.get('hoTen')), bai.data() as Pick<BaiLamDoc, 'may' | 'trangThai'> | undefined);
}

async function vao(maPhong: string, v: Partial<VaoPhongVao>): Promise<KetQuaVao> {
  const may = String(v.may ?? '');
  if (!laMa(v.sbd) || !/^[0-9a-f-]{36}$/.test(may)) throw new LoiNghiepVu('DU_LIEU_SAI');
  const sbd = v.sbd;

  const kq = await db.runTransaction(async (tx) => {
    const bayGio = Date.now();
    const phong = await tx.get(db.collection(BST.phong).doc(maPhong));
    if (!phong.exists) throw new LoiNghiepVu('PHONG_KHONG_CO');
    const { caId } = phong.data() as PhongDoc;
    // Đọc ca trong giao dịch: "Kết thúc ca" ghi vào tài liệu ca nên hai việc không xen nhau.
    const ca = kiemCaMo((await tx.get(db.collection(BST.caThi).doc(caId))).data() as CaThiDoc | undefined, bayGio);
    const hsSnap = (await tx.get(timHs(ca, sbd))).docs[0];
    if (!hsSnap) throw new LoiNghiepVu('SBD_KHONG_CO');
    const hsId = hsSnap.id;
    const hs = hsSnap.data() as HocSinhDoc;
    const ref = baiRef(`${caId}_${hsId}`);
    const s = await tx.get(ref);
    const truoc = s.exists ? (s.data() as BaiLamDoc) : baiMoi(caId, hsId, ca, hs, hatGiongNgauNhien());
    const x = xuLyVao(truoc, may, bayGio, ca);
    const sau = { ...truoc, ...x.capNhat };
    if (!s.exists) tx.create(ref, sau);
    else if (x.capNhat) tx.update(ref, x.capNhat);
    ghiSuKien(tx, ref, caId, ca.gvId, x.suKien, bayGio);
    // Lỗi có ghi (sự kiện máy khác) vẫn phải lưu: trả lỗi ra ngoài giao dịch thay vì ném.
    return x.loi ? { loi: x.loi } : { bai: sau, ca, baiId: ref.id };
  });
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
    const v = (req.data ?? {}) as Partial<VaoPhongTinVao | VaoSbdVao | VaoPhongVao>;
    const maPhong = String(v.maPhong ?? '');
    if (!/^[0-9]{6}$/.test(maPhong)) throw new LoiNghiepVu('PHONG_KHONG_CO');
    if (v.buoc === 'phong') return layThongTinPhong(maPhong);
    if (v.buoc === 'sbd') return layHoTen(maPhong, String((v as Partial<VaoSbdVao>).sbd ?? ''));
    if (v.buoc === 'vao') return vao(maPhong, v as Partial<VaoPhongVao>);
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
        bai, { rev: v.rev, doi: v.doi, suViec: v.suViec }, { maPhong: ca.maPhong, choXemDiem: ca.caiDat.choXemDiem }, de.dsCau,
        { banDapAn: dapAn.banDapAn, chapNhan: ca.chapNhan ?? {} }, bayGio, maNgauNhien,
      );
      if (x.capNhat) tx.update(ref, x.capNhat);
      ghiSuKien(tx, ref, bai.caId, bai.gvId, x.suKien, bayGio);
      return x.ra;
    });
  }),
);
