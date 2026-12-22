// Tách các dòng đọc từ file Word thành đề: câu hỏi, phương án, ngữ liệu và đáp án (đánh dấu ngay tại phương án hoặc ghi ở cuối đề).
// Phần thuần, không dính giao diện. Từng dạng câu tự nhận câu của mình qua `tuWord` (sổ registry.import).
import { dangCauNhap } from '../../question-types/registry.import';
import type { KhoiCauWord } from '../../question-types/_contract/types';
import type { CauGoc, NhomGoc, NoiDungDe } from '../kho-de';
import { DAU_DAM, DAU_NOI, type DongWord } from './docDocx';
import { docTieuDe, laDongTieuDe, laLoiDan, tenPhanWord } from './tieuDe';
import { DANG_NGOAI_MAY } from '../../core/utils/tinhChatDe';

export interface KetQuaTach {
  noiDung: NoiDungDe;
  /** Điều cần thầy/cô kiểm lại (câu thiếu đáp án, câu bị bỏ, hình không đọc được...). */
  canhBao: string[];
  soCau: number;
}

const DAU_DE = /^\s*(?:(?:câu|cau|question|q)\s*\.?\s*(\d{1,3})|(\d{1,3}))\s*(?:[.:)]\s*|\s+(?=\S))(?!\s*[-–]\s*\d)/iu;
const DAU_DAP_AN =
  /^\W*(?:(?:bảng|phần)\s+)?(?:đáp án|dap an|answer keys?|answers?|key|hướng dẫn chấm)(?:\s+(?:và|and|,)\s*(?:hướng dẫn chấm|biểu điểm|thang điểm|thang chấm))*\W*$/iu;
/** Tiêu đề một phần của đề ("PHẦN IV. Tự luận", "II. TỰ LUẬN (3 điểm)"): câu phía dưới phần Tự luận/Thực hành học sinh làm trên giấy. */
const DAU_PHAN = /^\W*(?:(?:phần|part)\s+(?:[ivx]+|\d{1,2})\b|[ivx]+\s*[.:)\-–]\s*\p{L})/iu;
const SO_PHAN = /^\W*(?:(?:phần|part)\s+([ivx]+|\d{1,2})\b|([ivx]+)\s*[.:)\-–]\s*\p{L})/iu;
const LA_MA: Record<string, number> = { i: 1, v: 5, x: 10 };
/** "PHẦN II. …" / "Part 2" / "III. TRẢ LỜI NGẮN" → 2 / 2 / 3. */
function soPhan(t: string): number | undefined {
  const m = SO_PHAN.exec(t);
  const s = (m?.[1] ?? m?.[2])?.toLowerCase();
  if (!s) return undefined;
  if (/^\d+$/.test(s)) return Number(s);
  return [...s].reduce((tong, c, i, a) => tong + (LA_MA[c] < (LA_MA[a[i + 1]] ?? 0) ? -LA_MA[c] : LA_MA[c]), 0);
}
const PHAN_TU_LUAN = /tự\s*luận/iu;
const PHAN_THUC_HANH = /thực\s*hành/iu;
/** "(1 điểm):" ngay sau số câu. */
const DIEM_CAU = /^\(\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*(?:điểm|đ)\s*\)\s*[:.]?\s*/iu;
const DAI_NGU_LIEU = 120;
/** Dòng tiêu đề của một đề nữa (mã đề khác) nằm sau phần đáp án. */
const TIEU_DE_DE_KHAC = /(?:đề|bài)\s+(?:kiểm\s+tra|thi)\s|(?:^|\s)kiểm\s+tra\s+(?:giữa|cuối|học|định)|thời\s+gian\s+làm|^\W*(?:đề\s+số|mã\s+đề)\s*[:.]?\s*[a-z]?\d/iu;
const TEN_MA_DE = /(?:đề\s+số|mã\s+đề(?:\s+thi)?)\s*[:.]?\s*[a-z]?\d{1,4}/iu;

interface Doan {
  nhan: string;
  tu: number;
  noi: number;
  den: number;
}

/** Tìm chuỗi nhãn A. B. C. (hoặc a) b) c)) nối tiếp nhau; bắt đầu từ nhãn `tiep` (A/a nếu chưa có phương án nào). */
function tachPa(t: string, tiep: string): { truoc: string; pa: Doan[] } {
  const cac = [...t.matchAll(/(?:^|(?<=\s))\*?\s*([A-Fa-f])\s*[.)]\s*(?=\S|$)/gu)];
  const pa: Doan[] = [];
  let can = tiep;
  for (const m of cac) {
    if (m[1] !== can) continue;
    pa.push({ nhan: m[1], tu: m.index, noi: m.index + m[0].length, den: t.length });
    can = String.fromCharCode(can.charCodeAt(0) + 1);
  }
  if (!pa.length) return { truoc: t, pa };
  pa.forEach((p, i) => (p.den = pa[i + 1]?.tu ?? t.length));
  return { truoc: t.slice(0, pa[0].tu), pa };
}

/** Nhãn "A." / "a)" được tô (chỉ tô nhãn, chữ phương án để nguyên: cách đánh dấu của file giaoviendoimoi.com). */
const nhanTo = (t: string, dau: number[], tu: number, den: number) => {
  let co = 0;
  for (let i = tu; i < den; i++) {
    if (/[\s*]/.test(t[i])) continue;
    if (!(dau[i] & DAU_NOI)) return false;
    co++;
  }
  return co > 0;
};

const nhanDau = (dau: number[], tu: number, den: number, bit: number) => {
  let tong = 0, co = 0;
  for (let i = tu; i < den; i++) {
    tong++;
    if (dau[i] & bit) co++;
  }
  return tong > 0 && co / tong >= 0.5;
};

/** Cắt đáp án ghi cuối đề thành bảng số câu → chữ thô. */
export function docDapAn(dong: DongWord[]): Map<number, string> {
  const kq = new Map<number, string>();
  const dat = (so: number, v: string) => {
    const x = v.trim().replace(/[\s,;]+$/, '');
    if (so > 0 && x && !kq.has(so)) kq.set(so, x);
  };
  const bang = dong.filter((d) => d.bang).map((d) => d.text.split('\t').map((c) => c.trim()));
  for (let i = 0; i + 1 < bang.length; i++) {
    // Hai hàng: hàng số câu, hàng đáp án (có thể có ô nhãn "Câu"/"Đáp án" đứng đầu).
    const [a, b] = [bang[i], bang[i + 1]];
    const dau = a.length === b.length && !/^\d+$/.test(a[0]) ? 1 : 0;
    const so = a.slice(dau), da = b.slice(dau);
    if (so.length > 1 && so.length === da.length && so.every((c) => /^\d{1,3}$/.test(c))) {
      so.forEach((c, k) => dat(Number(c), da[k]));
      i++;
    }
  }
  for (const d of dong) {
    if (d.bang) {
      const c = d.text.split('\t').map((x) => x.trim());
      for (let i = 0; i + 1 < c.length; i += 1) {
        const m = c[i].match(/^(?:câu|cau|question|q)?\s*(\d{1,3})\s*[.:)]?$/iu);
        if (m && c[i + 1]) {
          dat(Number(m[1]), c[i + 1]);
          i++;
        }
      }
      continue;
    }
    // Dòng chữ: "1. A  2. B", "Câu 3: a-Đ, b-S, c-Đ, d-S", "5: went / goes".
    const phan = d.text.split(/(?:^|[\s,;|])(?:câu|cau|question|q)?\s*(\d{1,3})\s*[.:)\-–](?=\s|[A-Za-zĐđ]|$)\s*/giu);
    for (let i = 1; i + 1 < phan.length; i += 2) dat(Number(phan[i]), phan[i + 1]);
  }
  return kq;
}

export function tachDe(dong: DongWord[], danhSoTuDong = false): KetQuaTach {
  const canhBao: string[] = [];
  const dongChu: DongWord[] = [];
  for (const d of dong) {
    const goc = d.text.replace(/\u00a0/g, ' ');
    const dau = goc.length - goc.trimStart().length;
    const x = { ...d, text: goc.trim(), dau: d.dau.slice(dau, dau + goc.trim().length) };
    if (x.text) dongChu.push(x);
    // Dòng chỉ có hình: gắn vào dòng trước để câu đó vẫn được nhắc "có hình".
    else if (x.hinh && dongChu.length) dongChu[dongChu.length - 1] = { ...dongChu[dongChu.length - 1], hinh: true };
  }

  const dauCau = dongChu.findIndex((d) => !d.bang && DAU_DE.test(d.text));
  let batDauKhoa = dongChu.findIndex((d, i) => i > dauCau && dauCau >= 0 && !d.bang && d.text.length < 40 && DAU_DAP_AN.test(d.text));
  if (batDauKhoa < 0) batDauKhoa = dongChu.length;
  const khoaDong = dongChu.slice(batDauKhoa).concat(batDauKhoa < dongChu.length ? [] : dongChu.filter((d) => d.bang));
  const khoa = docDapAn(khoaDong);
  // Đáp án chia theo phần ("PHẦN I." … "PHẦN II." …): mỗi phần đánh số câu lại từ 1, đọc riêng từng phần.
  const khoaPhan = new Map<number, Map<number, string>>();
  if (batDauKhoa < dongChu.length) {
    let p: number | undefined;
    let gom: DongWord[] = [];
    const xong = () => {
      if (p !== undefined && !khoaPhan.has(p)) khoaPhan.set(p, docDapAn(gom));
    };
    for (const d of khoaDong) {
      const s = !d.bang && d.text.length < 80 && DAU_PHAN.test(d.text) ? soPhan(d.text) : undefined;
      if (s === undefined) gom.push(d);
      else {
        xong();
        [p, gom] = [s, []];
      }
    }
    xong();
  }
  const dongDe = dongChu.slice(0, batDauKhoa).filter((d) => !(d.bang && batDauKhoa === dongChu.length && khoa.size));

  interface Cur { so: number; phan?: number; de: string[]; pa: KhoiCauWord['pa']; hinh: boolean; duoiPa: boolean[][]; ngoaiMay?: KhoiCauWord['ngoaiMay']; diem?: number }
  const khoi: { k: KhoiCauWord; nhom: number; hinh: boolean; phan?: number }[] = [];
  const nhom: NhomGoc[] = [{ ngu_lieu: null, cau: [] }];
  let cur: Cur | null = null;
  let dan: string[] = [];
  let trongTuLuan: KhoiCauWord['ngoaiMay'];
  let phan: number | undefined;

  const dongCau = () => {
    if (!cur) return;
    const tay = cur.duoiPa;
    const chon = (j: number) => {
      const x = tay.map((t) => t[j]);
      return x.some(Boolean) && !x.every(Boolean) ? x : null;
    };
    const dung = tay.map((t) => t[2]).some(Boolean) ? tay.map((t) => t[0] || t[2]) : (chon(0) ?? chon(3) ?? chon(1) ?? tay.map(() => false));
    const kp = cur.phan === undefined ? undefined : khoaPhan.get(cur.phan);
    const k: KhoiCauWord = {
      so: cur.so,
      de: cur.de.join('\n').replace(/[ \t]+/g, ' ').trim(),
      pa: cur.pa.map((p, i) => ({ ...p, danhDau: dung[i] })),
      dapAn: cur.ngoaiMay ? undefined : kp ? kp.get(cur.so) : khoa.get(cur.so),
      ...(cur.diem !== undefined && { diem: cur.diem }),
      ...(cur.ngoaiMay && { ngoaiMay: cur.ngoaiMay }),
    };
    khoi.push({ k, nhom: nhom.length - 1, hinh: cur.hinh, ...(kp && { phan: cur.phan }) });
    cur = null;
  };

  for (const d of dongDe) {
    if (!d.bang && d.text.length < 80 && DAU_PHAN.test(d.text)) {
      dongCau();
      trongTuLuan = PHAN_THUC_HANH.test(d.text) ? 'may_tinh' : PHAN_TU_LUAN.test(d.text) ? 'giay' : undefined;
      phan = soPhan(d.text);
      const ten = tenPhanWord(d.text);
      nhom.push({ ...(ten && { ten }), ngu_lieu: null, cau: [] });
      dan = [];
      continue;
    }
    const h = d.bang ? null : DAU_DE.exec(d.text);
    if (h && !(cur && /^[A-Fa-f]$/.test(d.text.charAt(0)) && /^[A-Fa-f]\s*[.)]/.test(d.text))) {
      dongCau();
      const chuaDan = dan.join('\n').trim();
      if (chuaDan.length > DAI_NGU_LIEU) {
        const cuoi = nhom[nhom.length - 1];
        const nl = { loai: 'passage', text: chuaDan };
        // Phần vừa mở chưa có câu nào: đoạn đọc thuộc luôn phần đó, giữ tên phần.
        if (cuoi.ngu_lieu || khoi.some((k) => k.nhom === nhom.length - 1)) nhom.push({ ngu_lieu: nl, cau: [] });
        else cuoi.ngu_lieu = nl;
      }
      dan = [];
      const diem = DIEM_CAU.exec(d.text.slice(h[0].length));
      cur = { so: Number(h[1] ?? h[2]), phan, de: [], pa: [], hinh: d.hinh, duoiPa: [], ngoaiMay: trongTuLuan, diem: diem ? Number(diem[1].replace(',', '.')) : undefined };
      const lech = h[0].length + (diem?.[0].length ?? 0);
      nhanDong(cur, d.text.slice(lech), d, lech);
      continue;
    }
    if (laLoiDan(d.text) && (!cur || cur.pa.length)) continue;
    if (!cur) {
      if (khoi.length || !laDongTieuDe(d)) dan.push(d.text);
      continue;
    }
    const roi = nhanDong(cur, d.text, d, 0);
    if (roi === 'dan') dan.push(d.text);
    cur.hinh ||= d.hinh;
  }
  dongCau();

  /** Đưa một dòng vào câu đang soạn: phương án hay phần đề. Trả 'dan' nếu là lời dẫn cho câu sau. */
  function nhanDong(c: Cur, t: string, d: DongWord, lech: number): 'dan' | void {
    const cuoi = c.pa[c.pa.length - 1]?.nhan;
    const tiep = cuoi ? String.fromCharCode(cuoi.charCodeAt(0) + 1) : 'A';
    let r = tachPa(t, tiep);
    if (!r.pa.length && !cuoi) r = tachPa(t, 'a');
    if (r.pa.length && !c.ngoaiMay && (!r.truoc.trim() || !c.pa.length)) {
      if (r.truoc.trim()) c.de.push(r.truoc.trim());
      for (const p of r.pa) {
        const sao = /^\*/.test(t.slice(p.tu, p.noi));
        const [a, b] = [lech + p.noi, lech + p.den];
        c.pa.push({ nhan: p.nhan, chu: t.slice(p.noi, p.den).trim().replace(/[ \t]+/g, ' '), danhDau: false });
        c.duoiPa.push([nhanDau(d.dau, a, b, DAU_NOI), nhanDau(d.dau, a, b, DAU_DAM), sao, nhanTo(t, d.dau, lech + p.tu, lech + p.noi)]);
      }
      return;
    }
    if (c.pa.length && !c.ngoaiMay) return 'dan';
    c.de.push(t.trim());
  }

  const cau: CauGoc[] = [];
  let thuTu = 0;
  const trungSo = new Set<string>();
  for (const { k, nhom: n, hinh, phan: p } of khoi) {
    const nhan = `Câu ${k.so}`;
    // Phần tự luận/thực hành thường đánh số lại từ 1 và không lấy đáp án cuối đề: không xét trùng số.
    // Phần có đáp án riêng ("PHẦN II." trong đáp án): số câu chỉ cần không trùng trong phần đó.
    if (!k.ngoaiMay) {
      const ma = `${p ?? ''}:${k.so}`;
      if (trungSo.has(ma)) canhBao.push(`${nhan}: số câu bị trùng, đáp án ở cuối đề có thể bị lệch`);
      trungSo.add(ma);
    }
    if (hinh) canhBao.push(`${nhan}: có hình ảnh hoặc công thức em chưa đọc được (công thức MathType: chuyển sang Equation của Word rồi tải lại)`);
    let kq = null as ReturnType<(typeof dangCauNhap)[number]['tuWord']>;
    let dang: (typeof dangCauNhap)[number] | undefined;
    for (const d of dangCauNhap) {
      kq = d.tuWord(k);
      if (kq) {
        dang = d;
        break;
      }
    }
    if (!kq || !dang) {
      canhBao.push(`${nhan}: không nhận ra dạng câu, em bỏ qua`);
      continue;
    }
    if ('lyDo' in kq) {
      canhBao.push(`${nhan}: ${kq.lyDo}, em bỏ qua`);
      continue;
    }
    if (kq.canhBao) canhBao.push(`${nhan}: ${kq.canhBao}`);
    const c = { id: `q${++thuTu}`, type: dang.id, v: dang.version, diem: k.diem && k.diem > 0 && k.diem <= 100 ? k.diem : dang.diem, ...kq.src } as CauGoc;
    nhom[n].cau.push(c);
    cau.push(c);
  }

  if (!cau.length) canhBao.unshift('Em không thấy câu nào. Mỗi câu cần bắt đầu bằng "Câu 1." hoặc "1.", phương án "A." "B." ...' + (danhSoTuDong ? ' File đang dùng đánh số tự động của Word nên số câu và chữ A, B, C không nằm trong văn bản: thầy/cô tắt đánh số (Numbering) hoặc gõ tay rồi tải lại.' : ''));
  else if (khoa.size === 0 && cau.some((c) => c.type !== 'tra-loi-ngan' && !DANG_NGOAI_MAY.includes(c.type)) && !khoi.some(({ k }) => k.pa.some((p) => p.danhDau)))
    canhBao.unshift('Em không thấy đáp án: không có bảng "Đáp án" cuối đề và không có phương án nào được gạch chân/tô màu/in đậm.');
  // Tiêu đề đọc từ dòng tiêu đề đầu tiên: bỏ qua ma trận/bảng đặc tả đứng trước đề (file giaoviendoimoi.com).
  const truocCau = dongChu.slice(0, Math.max(0, dauCau));
  const tieuDe = docTieuDe(truocCau.slice(Math.max(0, truocCau.findIndex(laDongTieuDe))));

  // Sau phần đáp án lại có tiêu đề đề và câu hỏi có phương án A: file nhiều mã đề, chỉ đề đầu được lấy.
  const sauDapAn = dongChu.slice(batDauKhoa);
  const j = sauDapAn.findIndex((d) => d.text.length < 300 && TIEU_DE_DE_KHAC.test(d.text));
  const coDeKhac = j >= 0 && sauDapAn.slice(j + 1).some((d, i, a) => !d.bang && DAU_DE.test(d.text) && (/^\*?\s*A\s*[.)]/.test(a[i + 1]?.text ?? '') || /\sA\s*[.)].*\sB\s*[.)]/.test(d.text)));
  if (cau.length && coDeKhac) {
    const ma = truocCau.map((d) => TEN_MA_DE.exec(d.text)?.[0]).find(Boolean)?.replace(/\s+/g, ' ').toLowerCase();
    const ten = ma ? ma.charAt(0).toUpperCase() + ma.slice(1) : 'đề đầu tiên';
    canhBao.unshift(`File có nhiều mã đề: em chỉ lấy ${ten}. Khi thi, app tự đảo thứ tự câu và phương án cho từng học sinh nên không cần thêm mã đề. Muốn dùng đề khác thì tách ra file riêng rồi tải lên.`);
  }
  return { noiDung: { ...(tieuDe && { tieuDe }), nhom: nhom.filter((n) => n.cau.length) }, canhBao, soCau: cau.length };
}
