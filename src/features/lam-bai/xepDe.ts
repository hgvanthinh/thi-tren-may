// Xếp đề theo hạt giống riêng của học sinh: thứ tự câu trong nhóm và phương án trong câu.
// Trang làm bài dùng để hiện đề; trang giáo viên dùng để in lại đúng mã đề em đó đã thấy (bài in lưu minh chứng).
import type { CauHocSinh, DeHocSinh, TraLoiCau } from '../../core/types/deThi';
import type { NguLieu } from '../../stimuli/schema';
import { layDangCauClient } from '../../question-types/registry.client';
import { xaoTheoHat } from '../../question-types/_contract/xao';

export interface CauHienThi {
  cau: CauHocSinh;
  pub: unknown;
  nguLieu: NguLieu | null;
  nhom: number;
}

export function xepDe(de: DeHocSinh, hat: number): CauHienThi[] {
  return de.nhom.flatMap((n, i) =>
    xaoTheoHat(n.cau.filter((c) => !layDangCauClient(c.type)?.ngoaiMay), hat + i).map((cau) => {
      const dang = layDangCauClient(cau.type);
      const hatCau = [...cau.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, hat);
      return { cau, pub: dang ? dang.shuffle(cau.pub, hatCau) : cau.pub, nguLieu: n.ngu_lieu, nhom: i };
    }),
  );
}

/** Câu tự luận / thực hành (làm ngoài phần mềm): giữ thứ tự đề, đánh số tiếp sau các câu làm trên máy. */
export function cauNgoaiMay(de: DeHocSinh, soCauMay: number): { stt: number; cau: CauHocSinh }[] {
  return de.nhom.flatMap((n) => n.cau.filter((c) => layDangCauClient(c.type)?.ngoaiMay)).map((cau, i) => ({ stt: soCauMay + i + 1, cau }));
}

/** Máy chủ không kiểm sâu câu trả lời: sai khuôn (gửi tay) thì coi như bỏ trống, để in không bị lỗi. */
function dungKhuon(loai: string, a: unknown): unknown {
  const kq = layDangCauClient(loai)?.answerSchema.safeParse(a);
  return kq?.success ? kq.data : undefined;
}

/** Số câu theo đề gốc (như trang soạn đề), để trang giáo viên gọi đúng "Câu 17" thay vì mã câu. */
export function sttCau(de: DeHocSinh): Record<string, number> {
  return Object.fromEntries(de.nhom.flatMap((n) => n.cau).map((c, i) => [c.id, i + 1]));
}

export interface CauBaiIn extends CauHienThi {
  stt: number;
  /** Câu trả lời học sinh đã gửi (undefined: bỏ trống). */
  ans: unknown;
  /** Điểm máy chấm của câu (null: bài chưa chấm). */
  cham: { tiLe: number; diem: number } | null;
}

/** Bài in của một học sinh: đề theo đúng thứ tự em đã thấy, kèm câu trả lời và điểm từng câu. */
export function baiIn(
  de: DeHocSinh,
  bai: { hatGiong: number; baiLam: Record<string, TraLoiCau>; chiTiet: Record<string, { tiLe: number; diem: number }> | null },
): { may: CauBaiIn[]; ngoaiMay: { stt: number; cau: CauHocSinh }[] } {
  const may = xepDe(de, bai.hatGiong).map((c, i) => ({
    ...c,
    stt: i + 1,
    ans: dungKhuon(c.cau.type, bai.baiLam?.[c.cau.id]?.a),
    cham: bai.chiTiet?.[c.cau.id] ?? null,
  }));
  return { may, ngoaiMay: cauNgoaiMay(de, may.length) };
}
