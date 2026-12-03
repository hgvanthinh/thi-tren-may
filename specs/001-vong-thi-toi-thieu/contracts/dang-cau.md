# Contract: khuôn dạng câu (`src/question-types/_contract/types.ts`)

| Phần | Nằm ở | Chữ ký | Ghi chú |
|---|---|---|---|
| `id`, `version` | shared | `string`, `number` | `id` = tên thư mục |
| `publicSchema` | shared | zod | bản học sinh |
| `answerSchema` | shared | zod | câu trả lời; giới hạn độ dài (trả lời ngắn ≤ 100 ký tự) |
| `shuffle(pub, seed)` | shared | `(Pub, number) => Pub` | mỗi phương án/ý mang `goc`; không đổi tập `goc` |
| `HienThi`, `isAnswered`, `isPartial` | client | React component, `(Ans?) => boolean` | |
| `sourceSchema` | server | zod | đề gốc có đáp án |
| `split(src)` | server | `(Src) => { pub, key }` | |
| `grade(ans, key, accepted, v)` | server | `=> { tiLe: 0..1, chiTiet? }` | `ans` chưa kiểm: sai khuôn → `tiLe 0`, không ném lỗi |
| `viDu` | `viDu.ts` (chỉ test) | `ViDuDangCau` | `src`, `srcKhacDapAn`, `dung`, `sai[]`, `saiKhuon[]` |

## Ba dạng của vòng này

| Dạng | Nguồn (`Src`) | Bản HS (`Pub`) | Đáp án (`Key`) | Trả lời (`Ans`) | Chấm |
|---|---|---|---|---|---|
| `trac-nghiem` | `de`, `phuong_an[2..6]`, `dung` | `de`, `phuong_an[{goc,text}]` | `dung` | `{chon: int}` | đúng 1, sai 0 |
| `dung-sai` | `de`, `y[4]`, `dung: bool[4]` | `de`, `y[{goc,text}]` | `dung[4]` | `{chon: (bool\|null)[4]}` | số ý đúng 0/1/2/3/4 → 0/0,1/0,25/0,5/1 |
| `tra-loi-ngan` | `de`, `dap_an: string[≥1]` | `de` | `dap_an` đã chuẩn hoá | `{viet: string ≤100}` | chuẩn hoá (NFC, trim, gộp khoảng trắng, chữ thường, `’`→`'`) rồi so với `dap_an` ∪ `accepted` |

`dung-sai`: không xáo 4 ý (giữ a–d như đề giấy); `isPartial` = đã chọn 1–3 ý.

## Bộ kiểm tra chung (`_contract/contract.test.ts`, lặp qua `registry.server`)

1. `split(src).pub` hợp `publicSchema`; `split(srcKhacDapAn).pub` deep-equal `split(src).pub` (bản HS không mang thông tin đáp án); chuỗi đáp án dài ≥ 3 ký tự không xuất hiện trong JSON bản HS.
2. Bỏ trống (`undefined`, `null`, `{}`) → `tiLe = 0`.
3. Chấm hai lần cùng kết quả; `0 ≤ tiLe ≤ 1` cho `dung`, mọi `sai`, mọi `saiKhuon`.
4. `dung` → `tiLe = 1`; mỗi `sai` → `tiLe < 1`.
5. `shuffle` cùng hạt giống → cùng kết quả; tập `goc` giữ nguyên; trả lời theo `goc` sau xáo vẫn chấm đúng.
6. Mỗi `saiKhuon` bị `answerSchema` từ chối và chấm ra 0, không ném lỗi.
7. `registry.client` và `registry.server` có cùng danh sách `id`/`version`.
