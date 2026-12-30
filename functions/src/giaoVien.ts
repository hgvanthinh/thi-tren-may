// Hàm của giáo viên. Giáo viên đăng nhập Google bằng Firebase Auth của chính project này.
// Mọi hàm cần đăng nhập và tự kiểm chủ sở hữu (gvId = uid).
import { onCall, type CallableOptions } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions';
import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { BST, type GiaoVienDoc, type BaiLamDoc, type CaThiDoc, type DapAnDoc, type DeDongBangDoc, type PhongDoc } from '../../src/core/types/firestore';
import type { MoCaRa, XoaLopRa } from '../../src/core/types/api';
import { dongBangDe, LoiDe } from '../../src/features/de-thi';
import { choPhepHienDiem } from '../../src/core/utils/tinhChatDe';
import { db, BAT_APP_CHECK, bocLoi, canGiaoVien, ghiSuKien, layDapAn, layDeDongBang, maNgauNhien, maPhongNgauNhien } from './nen';
import { LoiNghiepVu } from './loi';
import { AN_HAN_MS, canTuKetThuc, cham, hanNopCa, kiemDongY, kiemMoCa, kiemXoaLop, laMa, xuLyKetThuc, xuLyMoKhoa, type DuLieuCham, type KetQuaXuLy } from './xuLy';

const GV: CallableOptions = { enforceAppCheck: BAT_APP_CHECK };
const LA_BAI = /^[A-Za-z0-9]{1,40}_[A-Za-z0-9]{1,40}$/;

// ---------- Mở ca ----------

export const moCa = onCall(GV, (req) =>
  bocLoi('moCa', async (): Promise<MoCaRa> => {
    const uid = canGiaoVien(req.auth);
    const v = kiemMoCa(req.data);
    const gv = db.collection(BST.giaoVien).doc(uid);
    const [deS, lopS] = await Promise.all([gv.collection(BST.de).doc(v.deId).get(), gv.collection(BST.lop).doc(v.lopId).get()]);
    if (!deS.exists || !lopS.exists) throw new LoiNghiepVu('KHONG_CO');

    let dong;
    try {
      dong = await dongBangDe(deS.get('noiDung'));
    } catch (e) {
      if (e instanceof LoiDe) throw new LoiNghiepVu('DE_LOI', { cau: e.message.split(':')[1] });
      throw e;
    }

    // Câu trả lời ngắn có thể đổi điểm sau khi giáo viên thêm cách viết chấp nhận: không cho hiện điểm ngay.
    if (v.choXemDiem && !choPhepHienDiem(Object.values(dong.ds_cau))) throw new LoiNghiepVu('XEM_DIEM_KHONG_DUNG');

    const bayGio = Date.now();
    const snapRef = db.collection(BST.deDongBang).doc();
    const deDong: DeDongBangDoc = {
      gvId: uid, deId: v.deId, banHs: dong.ban_hs, dsCau: dong.ds_cau, diemToiDa: dong.diem_toi_da, diemNgoaiMay: dong.diem_ngoai_may, maBam: dong.ma_bam, taoLuc: bayGio,
    };
    const dapAn: DapAnDoc = { gvId: uid, banDapAn: dong.ban_dap_an };
    const lo = db.batch();
    lo.create(snapRef, deDong);
    lo.create(db.collection(BST.dapAn).doc(snapRef.id), dapAn);
    await lo.commit();

    const caRef = db.collection(BST.caThi).doc();
    const hanNop = hanNopCa(bayGio, v);
    const ca: CaThiDoc = {
      gvId: uid, deId: v.deId, lopId: v.lopId, snapId: snapRef.id,
      ten: `${String(deS.get('ten'))} · ${String(lopS.get('ten'))}`.slice(0, 260),
      tenDe: String(deS.get('ten')), tenLop: String(lopS.get('ten')),
      maPhong: '', batDau: bayGio, thoiLuongPhut: v.thoiLuongPhut, vaoMuonPhut: v.vaoMuonPhut, hanNop,
      caiDat: { khoaSau: v.khoaSau, soLanNghe: v.soLanNghe, choXemDiem: v.choXemDiem },
      trangThai: 'mo', soCau: Object.keys(dong.ds_cau).length, diemToiDa: dong.diem_toi_da, diemNgoaiMay: dong.diem_ngoai_may, chapNhan: {}, taoLuc: bayGio,
    };
    // Mã phòng không trùng với ca đang mở: giữ chỗ phong/{mã} trong cùng giao dịch tạo ca.
    for (let lan = 0; lan < 8; lan++) {
      const maPhong = maPhongNgauNhien();
      const phongRef = db.collection(BST.phong).doc(maPhong);
      const duoc = await db.runTransaction(async (tx) => {
        const p = await tx.get(phongRef);
        if (p.exists && (p.data() as PhongDoc).hetHan > Date.now()) return false;
        const giu: PhongDoc = { caId: caRef.id, gvId: uid, hetHan: hanNop + AN_HAN_MS };
        tx.set(phongRef, giu);
        tx.create(caRef, { ...ca, maPhong });
        return true;
      });
      if (duoc) return { caId: caRef.id, maPhong, hanNop };
    }
    throw new Error('het_ma_phong');
  }),
);

// ---------- Theo dõi: mở khoá, kết thúc ca ----------

export const moKhoa = onCall(GV, (req) =>
  bocLoi('moKhoa', async () => {
    const uid = canGiaoVien(req.auth);
    const v = (req.data ?? {}) as { baiId?: unknown; doiMay?: unknown };
    if (typeof v.baiId !== 'string' || !LA_BAI.test(v.baiId)) throw new LoiNghiepVu('DU_LIEU_SAI');
    const ref = db.collection(BST.baiLam).doc(v.baiId);
    await db.runTransaction(async (tx) => {
      const bai = (await tx.get(ref)).data() as BaiLamDoc | undefined;
      if (!bai || bai.gvId !== uid) throw new LoiNghiepVu('KHONG_CO');
      const x = xuLyMoKhoa(bai, v.doiMay === true);
      if (x.capNhat) tx.update(ref, x.capNhat);
      ghiSuKien(tx, ref, bai.caId, bai.gvId, x.suKien, Date.now());
    });
    return { ok: true };
  }),
);

async function docCaCuaMinh(uid: string, caId: unknown): Promise<CaThiDoc & { id: string }> {
  if (!laMa(caId)) throw new LoiNghiepVu('DU_LIEU_SAI');
  const ca = (await db.collection(BST.caThi).doc(caId).get()).data() as CaThiDoc | undefined;
  if (!ca || ca.gvId !== uid) throw new LoiNghiepVu('KHONG_CO');
  return { ...ca, id: caId };
}

/** Chạy `viec` cho từng bài (mỗi bài một giao dịch, tối đa 25 bài cùng lúc). Trả số bài có ghi. */
async function quaTungBai(caId: string, chiDaNop: boolean, viec: (bai: BaiLamDoc, bayGio: number) => KetQuaXuLy): Promise<number> {
  let q = db.collection(BST.baiLam).where('caId', '==', caId);
  if (chiDaNop) q = q.where('trangThai', '==', 'da_nop');
  const ds = (await q.select().get()).docs;
  let so = 0;
  for (let i = 0; i < ds.length; i += 25) {
    const kq = await Promise.all(
      ds.slice(i, i + 25).map((d) =>
        db.runTransaction(async (tx) => {
          const bai = (await tx.get(d.ref)).data() as BaiLamDoc | undefined;
          if (!bai) return false;
          const bayGio = Date.now();
          const x = viec(bai, bayGio);
          if (!x.capNhat) return false;
          tx.update(d.ref, x.capNhat);
          ghiSuKien(tx, d.ref, bai.caId, bai.gvId, x.suKien, bayGio);
          return true;
        }),
      ),
    );
    so += kq.filter(Boolean).length;
  }
  return so;
}

/** Đóng ca: trạng thái kết thúc, hạn nộp không quá bây giờ, bỏ giữ mã phòng. Ca đã đóng rồi thì trả null. */
async function dongCa(caId: string): Promise<CaThiDoc | null> {
  const caRef = db.collection(BST.caThi).doc(caId);
  return db.runTransaction(async (tx) => {
    const c = (await tx.get(caRef)).data() as CaThiDoc;
    if (c.trangThai === 'ket_thuc') return null;
    const phongRef = db.collection(BST.phong).doc(c.maPhong);
    const p = await tx.get(phongRef);
    const hanNop = Math.min(c.hanNop, Date.now());
    tx.update(caRef, { trangThai: 'ket_thuc', hanNop });
    // Bỏ giữ mã phòng: không ai vào được nữa, mã được dùng lại cho ca khác.
    if (p.exists && (p.data() as PhongDoc).caId === caId) tx.delete(phongRef);
    return { ...c, hanNop };
  });
}

/** Chốt và chấm mọi bài đã vào mà chưa nộp, bằng lần lưu gần nhất. Trả số bài được chốt. */
async function chotBai(caId: string, ca: CaThiDoc): Promise<number> {
  const d: DuLieuCham = { banDapAn: (await layDapAn(ca.snapId)).banDapAn, chapNhan: ca.chapNhan ?? {} };
  return quaTungBai(caId, false, (bai, bayGio) => xuLyKetThuc(bai, ca.maPhong, d, bayGio, maNgauNhien));
}

export const ketThucCa = onCall(GV, (req) =>
  bocLoi('ketThucCa', async () => {
    const uid = canGiaoVien(req.auth);
    const ca = await docCaCuaMinh(uid, (req.data as { caId?: unknown } | null)?.caId);
    // Ca đã đóng từ trước vẫn chốt tiếp: lần trước có thể hỏng giữa chừng (bài đã nộp được bỏ qua).
    return { soBai: await chotBai(ca.id, (await dongCa(ca.id)) ?? ca) };
  }),
);

/**
 * Hẹn giờ 5 phút một lần: tự kết thúc ca đã quá hạn nộp + ân hạn mà giáo viên chưa bấm "Kết thúc ca",
 * để bài của máy tắt/mất mạng lúc hết giờ vẫn được chốt và chấm.
 * Chốt bài trước, đóng ca sau: lỗi giữa chừng thì ca vẫn mở, lần chạy sau làm tiếp (bài đã chốt được bỏ qua).
 */
export const tuKetThucCa = onSchedule({ schedule: 'every 5 minutes', timeoutSeconds: 300, maxInstances: 1 }, async () => {
  const bayGio = Date.now();
  const ds = (await db.collection(BST.caThi).where('trangThai', '==', 'mo').get()).docs;
  for (const s of ds) {
    const ca = s.data() as CaThiDoc;
    if (!canTuKetThuc(ca, bayGio)) continue;
    try {
      await chotBai(s.id, ca);
      await dongCa(s.id);
    } catch (e) {
      logger.error('tuKetThucCa', { caId: s.id, ma: (e as { code?: unknown }).code ?? 'loi' });
    }
  }
});

// ---------- Kết quả: chấp nhận thêm cách viết, chấm lại ----------

async function chamLai(caId: string): Promise<number> {
  const ca = (await db.collection(BST.caThi).doc(caId).get()).data() as CaThiDoc;
  const d: DuLieuCham = { banDapAn: (await layDapAn(ca.snapId)).banDapAn, chapNhan: ca.chapNhan ?? {} };
  return quaTungBai(caId, true, (bai, bayGio) => (bai.trangThai === 'da_nop' ? { capNhat: cham(bai.baiLam, d, bayGio), suKien: [] } : { capNhat: null, suKien: [] }));
}

export const themDapAn = onCall(GV, (req) =>
  bocLoi('themDapAn', async () => {
    const uid = canGiaoVien(req.auth);
    const v = (req.data ?? {}) as { caId?: unknown; cauId?: unknown; dapAn?: unknown };
    const ca = await docCaCuaMinh(uid, v.caId);
    const dapAn = typeof v.dapAn === 'string' ? v.dapAn.trim() : '';
    const de = await layDeDongBang(ca.snapId);
    if (typeof v.cauId !== 'string' || !Object.hasOwn(de.dsCau, v.cauId) || dapAn.length < 1 || dapAn.length > 100) {
      throw new LoiNghiepVu('DU_LIEU_SAI');
    }
    await db.collection(BST.caThi).doc(ca.id).update(new FieldPath('chapNhan', v.cauId), FieldValue.arrayUnion(dapAn));
    return { soBai: await chamLai(ca.id) };
  }),
);

export const chamCa = onCall(GV, (req) =>
  bocLoi('chamCa', async () => {
    const uid = canGiaoVien(req.auth);
    const ca = await docCaCuaMinh(uid, (req.data as { caId?: unknown } | null)?.caId);
    return { soBai: await chamLai(ca.id) };
  }),
);

// ---------- Lớp: xoá lớp cùng mọi ca thi của lớp ----------

/**
 * Xoá theo thứ tự con trước, lớp sau cùng: lỗi giữa chừng thì lớp vẫn còn, giáo viên bấm xoá lại là xoá tiếp.
 * Mỗi ca: bài làm (kèm sự kiện) → đề đóng băng, bản đáp án, giữ chỗ mã phòng → ca. Cuối cùng: học sinh → lớp.
 */
export const xoaLop = onCall({ ...GV, timeoutSeconds: 300 }, (req) =>
  bocLoi('xoaLop', async (): Promise<XoaLopRa> => {
    const uid = canGiaoVien(req.auth);
    const lopId = (req.data as { lopId?: unknown } | null)?.lopId;
    if (!laMa(lopId)) throw new LoiNghiepVu('DU_LIEU_SAI');
    const lopRef = db.collection(BST.giaoVien).doc(uid).collection(BST.lop).doc(lopId);
    if (!(await lopRef.get()).exists) throw new LoiNghiepVu('KHONG_CO');
    const dsCa = (await db.collection(BST.caThi).where('gvId', '==', uid).where('lopId', '==', lopId).get()).docs;
    kiemXoaLop(dsCa.map((d) => d.data() as CaThiDoc), Date.now());

    const bw = db.bulkWriter();
    let soBai = 0;
    for (const c of dsCa) {
      const ca = c.data() as CaThiDoc;
      const dsBai = (await db.collection(BST.baiLam).where('caId', '==', c.id).select().get()).docs;
      await Promise.all(dsBai.map((b) => db.recursiveDelete(b.ref, bw)));
      soBai += dsBai.length;
      const phongRef = ca.maPhong ? db.collection(BST.phong).doc(ca.maPhong) : null;
      if (phongRef) {
        await db.runTransaction(async (tx) => {
          const p = await tx.get(phongRef);
          if (p.exists && (p.data() as PhongDoc).caId === c.id) tx.delete(phongRef);
        });
      }
      await Promise.all([bw.delete(db.collection(BST.deDongBang).doc(ca.snapId)), bw.delete(db.collection(BST.dapAn).doc(ca.snapId)), bw.flush()]);
      await Promise.all([bw.delete(c.ref), bw.flush()]);
    }
    await db.recursiveDelete(lopRef, bw);
    await bw.close();
    return { soCa: dsCa.length, soBai };
  }),
);

// ---------- Đồng ý điều khoản: ghi bằng chứng bằng giờ máy chủ (giáo viên không tự sửa được trường dongY) ----------

export const dongYDieuKhoan = onCall(GV, (req) =>
  bocLoi('dongYDieuKhoan', async () => {
    const uid = canGiaoVien(req.auth);
    const dongY = { phienBan: kiemDongY(req.data as { phienBan?: unknown } | null), luc: Date.now() };
    const gvRef = db.collection(BST.giaoVien).doc(uid);
    const lo = db.batch();
    lo.set(gvRef, { dongY } satisfies GiaoVienDoc, { merge: true });
    lo.create(gvRef.collection(BST.lichSuDongY).doc(), dongY);
    await lo.commit();
    return { ok: true };
  }),
);
