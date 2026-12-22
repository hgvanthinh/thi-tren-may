// Hình trong đề.
// - Lúc soạn (dán, chọn từ máy, nhập Word, cắt): hình chỉ nằm trên máy giáo viên (IndexedDB), trong chữ là `<img src="tam:…">`.
//   Bỏ ngang, xoá, cắt lại… không sinh tệp nào trên máy chủ.
// - Bấm Lưu đề: `taiAnhTamLen` tải những hình còn trong đề lên Storage (anh/{uid}/{tên ngẫu nhiên}.{đuôi}, luật storage.rules),
//   thay bằng đường dẫn có token: học sinh xem không cần đăng nhập, không cần Firebase SDK.
// - Hình trên máy chủ không còn đề/ca nào dùng: hàm hẹn giờ donAnh (functions/src/donAnh.ts) xoá.
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { doiLoi, khoAnh } from '../../core/services/firebase';
import { ANH_TOI_DA_BYTE } from '../../core/constants/hangSo';
import { maAnhTam, tachCongThuc, theAnh, type NutToan } from '../../core/utils/congThuc';

export { maAnhTam };

/** Cạnh dài nhất khi lưu (ảnh chụp màn hình lớn được thu nhỏ) và bề ngang tối đa khi mới chèn vào đề. */
const CANH_TOI_DA = 1600;
const RONG_HIEN = 560;
const DUOI: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' };

const hex32 = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Tải một hình lên, trả đường dẫn có token. */
export async function taiAnhLen(gvId: string, du: Uint8Array, loai: string): Promise<string> {
  const duoi = DUOI[loai];
  if (!duoi) throw new Error('Loại hình chưa hỗ trợ');
  const r = ref(khoAnh, `anh/${gvId}/${hex32()}.${duoi}`);
  try {
    await uploadBytes(r, du, { contentType: loai, cacheControl: 'public, max-age=31536000, immutable' });
    return await getDownloadURL(r);
  } catch (e) {
    throw doiLoi(e);
  }
}

// ---------- Kho tạm trên máy (IndexedDB) ----------

const moKho = () =>
  new Promise<IDBDatabase>((xong, hong) => {
    const r = indexedDB.open('ttm_anh_tam', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('anh');
    r.onsuccess = () => xong(r.result);
    r.onerror = () => hong(r.error);
  });
const lam = <T,>(che: IDBTransactionMode, f: (k: IDBObjectStore) => IDBRequest<T>) =>
  moKho().then(
    (db) =>
      new Promise<T>((xong, hong) => {
        const r = f(db.transaction('anh', che).objectStore('anh'));
        r.onsuccess = () => xong(r.result);
        r.onerror = () => hong(r.error);
      }),
  );

/** Địa chỉ xem được (blob:) của hình tạm đã nạp. */
const daNap = new Map<string, string>();
/** Cho AnhTamCtx (core/utils/ChuCongThuc): `tam:…` → địa chỉ xem được, chưa nạp thì undefined. */
export const xemAnhTam = (src: string) => daNap.get(src.slice(4));


/** Nạp các hình tạm chưa có địa chỉ xem; trả true nếu có hình mới nạp (cần vẽ lại). */
export async function napAnhTam(ma: string[]): Promise<boolean> {
  let co = false;
  for (const id of ma.filter((x) => !daNap.has(x))) {
    const b = await lam<Blob | undefined>('readonly', (k) => k.get(id));
    if (b) {
      daNap.set(id, URL.createObjectURL(b));
      co = true;
    }
  }
  return co;
}

/** Thu nhỏ nếu quá lớn, đổi sang PNG/JPG nếu cần, cất vào kho tạm. Trả `src` (tam:…) và cỡ thật (px). */
export async function luuAnhTam(f: Blob): Promise<{ src: string; rong: number; cao: number }> {
  let hinh: ImageBitmap;
  try {
    hinh = await createImageBitmap(f);
  } catch {
    throw new Error('Không đọc được hình này (chỉ nhận PNG, JPG, GIF, WebP).');
  }
  const ti = Math.min(1, CANH_TOI_DA / Math.max(hinh.width, hinh.height));
  const [rong, cao] = [Math.round(hinh.width * ti), Math.round(hinh.height * ti)];
  let tep: Blob = f;
  if (ti < 1 || !DUOI[f.type] || f.size > ANH_TOI_DA_BYTE) tep = await veLai(hinh, 0, 0, hinh.width, hinh.height, rong, cao);
  hinh.close();
  if (tep.size > ANH_TOI_DA_BYTE) throw new Error('Hình lớn quá (tối đa 2 MB).');
  const id = hex32();
  await lam('readwrite', (k) => k.put(tep, id));
  daNap.set(id, URL.createObjectURL(tep));
  return { src: `tam:${id}`, rong, cao };
}

/** Vẽ một vùng của hình ra tệp mới (PNG; quá 2 MB thì JPG). */
async function veLai(h: ImageBitmap, x: number, y: number, w: number, hh: number, rong: number, cao: number): Promise<Blob> {
  const c = document.createElement('canvas');
  [c.width, c.height] = [rong, cao];
  c.getContext('2d')!.drawImage(h, x, y, w, hh, 0, 0, rong, cao);
  const ra = (loai: string, chat?: number) => new Promise<Blob | null>((xong) => c.toBlob(xong, loai, chat));
  let b = await ra('image/png');
  if (!b || b.size > ANH_TOI_DA_BYTE) b = (await ra('image/jpeg', 0.85)) ?? b;
  if (!b) throw new Error('Không xử lý được hình này.');
  return b;
}

/** Hình dán/chọn từ máy: cất vào kho tạm, trả thẻ `<img>` (bề ngang hiện tối đa RONG_HIEN) để chèn vào chữ. */
export async function themAnhTam(f: Blob): Promise<string> {
  const a = await luuAnhTam(f);
  const hien = Math.min(1, RONG_HIEN / a.rong);
  return theAnh(a.src, a.rong * hien, a.cao * hien);
}

/** Vùng cắt, tính theo phần của hình (0..1). */
export interface VungCat {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Cắt hình của thẻ `the` theo vùng `v`: ra hình tạm mới, cỡ hiện giữ đúng tỉ lệ cũ. Hình đã lưu trên máy chủ thì phải tải về
 * được (Storage cần cấu hình CORS), không được thì báo.
 */
export async function catAnh(the: string, v: VungCat): Promise<string> {
  const n = tachCongThuc(the)[0] as NutToan;
  const src = n.tt.src;
  let b: Blob | undefined;
  if (src.startsWith('tam:')) b = await lam<Blob | undefined>('readonly', (k) => k.get(src.slice(4)));
  else
    try {
      b = await (await fetch(src)).blob();
    } catch {
      throw new Error('Chưa cắt được hình đã lưu trước đây. Xoá hình rồi dán lại bản đã cắt.');
    }
  if (!b) throw new Error('Hình này không còn trên máy, hãy chèn lại.');
  const h = await createImageBitmap(b);
  const [x, y, w, hh] = [v.x * h.width, v.y * h.height, v.w * h.width, v.h * h.height].map(Math.round);
  const moi = await veLai(h, x, y, Math.max(1, w), Math.max(1, hh), Math.max(1, w), Math.max(1, hh));
  h.close();
  const a = await luuAnhTam(moi);
  const [rong, cao] = [Number(n.tt.width) || a.rong, Number(n.tt.height) || a.cao];
  return theAnh(a.src, rong * v.w, cao * v.h);
}

/** Lúc lưu đề: tải các hình tạm còn trong `x` lên Storage, trả bản đã thay địa chỉ. `bao(i, tong)` để hiện tiến độ. */
export async function taiAnhTamLen<T>(gvId: string, x: T, bao?: (i: number, tong: number) => void): Promise<T> {
  const ma = maAnhTam(x);
  let s = JSON.stringify(x);
  for (const [i, id] of ma.entries()) {
    bao?.(i + 1, ma.length);
    const b = await lam<Blob | undefined>('readonly', (k) => k.get(id));
    if (!b) throw new Error('Có hình không còn trên máy này (soạn ở máy khác?). Hãy xoá hình đó rồi chèn lại.');
    s = s.replaceAll(`tam:${id}`, await taiAnhLen(gvId, new Uint8Array(await b.arrayBuffer()), b.type));
  }
  return JSON.parse(s) as T;
}

/** Xoá hình tạm không còn bản nháp nào dùng (`giu`: mã hình đang dùng). Lỗi thì bỏ qua: chỉ là dọn dẹp. */
export async function donAnhTam(giu: Set<string>): Promise<void> {
  try {
    const ds = await lam<IDBValidKey[]>('readonly', (k) => k.getAllKeys());
    for (const id of ds) if (typeof id === 'string' && !giu.has(id)) await lam('readwrite', (k) => k.delete(id));
  } catch {
    /* trình duyệt chặn IndexedDB: không có gì để dọn */
  }
}
