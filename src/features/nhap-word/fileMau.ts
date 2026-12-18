// File Word mẫu cho giáo viên tải về: đủ các dạng câu nhập được từ Word (trắc nghiệm, đúng/sai, trả lời ngắn)
// và các cách ghi đáp án. Tạo ngay trên máy bằng fflate, không cần tệp tĩnh. Test đọc lại bằng chính bộ tách đề.
import { strToU8, zipSync } from 'fflate';

export const TEN_FILE_MAU = 'de-mau-thi-tren-may.docx';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const ma = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Một đoạn chữ; `tab` = "\t" trong chữ thành phím Tab. `dam`: in đậm; `dau`: gạch chân + chữ đỏ (đánh dấu đáp án). */
type Chu = string | { t: string; dam?: boolean; dau?: boolean };
const doan = (...chu: Chu[]) =>
  `<w:p>${chu
    .map((c) => {
      const { t, dam, dau } = typeof c === 'string' ? { t: c } : c;
      const rpr = (dam ? '<w:b/>' : '') + (dau ? '<w:color w:val="FF0000"/><w:u w:val="single"/>' : '');
      const noi = t
        .split('\t')
        .map((x) => (x ? `<w:t xml:space="preserve">${ma(x)}</w:t>` : ''))
        .join('<w:tab/>');
      return `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}${noi}</w:r>`;
    })
    .join('')}</w:p>`;
const giua = (t: string) => `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${ma(t)}</w:t></w:r></w:p>`;
const o = (t: string) => `<w:tc><w:tcPr><w:tcW w:w="1200" w:type="dxa"/></w:tcPr>${giua(t)}</w:tc>`;
const bang = (...hang: string[][]) => {
  const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((b) => `<w:${b} w:val="single" w:sz="4" w:color="000000"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblBorders>${vien}</w:tblBorders></w:tblPr>${hang.map((h) => `<w:tr>${h.map(o).join('')}</w:tr>`).join('')}</w:tbl>`;
};
const cau = (so: number, de: string) => doan({ t: `Câu ${so}. `, dam: true }, de);

const NOI_DUNG = [
  giua('TRƯỜNG THCS MẪU'),
  giua('ĐỀ KIỂM TRA GIỮA KÌ I'),
  giua('Môn: Tin học 7'),
  giua('Thời gian làm bài: 45 phút'),
  doan(''),
  doan({ t: 'PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN', dam: true }),
  cau(1, 'Thiết bị nào sau đây là thiết bị vào của máy tính?'),
  doan('A. Màn hình'),
  doan('B. Loa'),
  doan('C. Bàn phím'),
  doan('D. Máy in'),
  cau(2, 'Tệp văn bản soạn bằng Word thường có phần mở rộng là'),
  doan('A. .xlsx\tB. .docx\tC. .pptx\tD. .mp3'),
  cau(3, 'Đơn vị đo dung lượng thông tin nhỏ nhất là'),
  doan('A. Byte\t', { t: 'B. Bit', dau: true }),
  doan('C. Kilobyte\tD. Megabyte'),
  doan({ t: 'PHẦN II. TRẮC NGHIỆM ĐÚNG SAI', dam: true }),
  cau(4, 'Khi sử dụng mạng xã hội, em cần lưu ý:'),
  doan('a) Không chia sẻ mật khẩu cho người khác.'),
  doan('b) Kết bạn với mọi người lạ để có nhiều bạn.'),
  doan('c) Suy nghĩ kĩ trước khi đăng ảnh, thông tin cá nhân.'),
  doan('d) Tin nhắn có đường liên kết lạ thì nên bấm vào xem ngay.'),
  doan({ t: 'PHẦN III. TRẢ LỜI NGẮN', dam: true }),
  cau(5, '1 KB bằng bao nhiêu byte?'),
  cau(6, 'Tổ hợp phím tắt để sao chép trong Word là gì?'),
  doan(''),
  giua('ĐÁP ÁN'),
  bang(['Câu', '1', '2'], ['Đáp án', 'C', 'B']),
  doan('Câu 4: a-Đ, b-S, c-Đ, d-S'),
  doan('Câu 5: 1024'),
  doan('Câu 6: Ctrl+C / Ctrl + C'),
].join('');

const KIEU =
  `<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>` +
  `<w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60"/></w:pPr></w:pPrDefault></w:docDefaults></w:styles>`;

/** Bytes của file .docx mẫu. */
export function taoFileMau(): Uint8Array {
  const xml = (s: string) => strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${s}`);
  return zipSync({
    '[Content_Types].xml': xml(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
        '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
        '</Types>',
    ),
    '_rels/.rels': xml(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        `<Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`,
    ),
    'word/_rels/document.xml.rels': xml(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        `<Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    ),
    'word/styles.xml': xml(KIEU),
    'word/document.xml': xml(
      `<w:document xmlns:w="${W}" xmlns:r="${R}"><w:body>${NOI_DUNG}` +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1418" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>' +
        '</w:body></w:document>',
    ),
  });
}

/** Tải file mẫu về máy giáo viên. */
export function taiFileMau() {
  const url = URL.createObjectURL(new Blob([taoFileMau() as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = TEN_FILE_MAU;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
