import { describe, it, expect } from 'vitest';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { BaiLamDoc } from '../../core/types/firestore';
import { bangDiem, bangMauLop, bangSbd, tenTepCa } from './bangDiem';
import { docXlsx } from './docXlsx';
import { taoXlsx, taoZip } from './xlsx';

const hs = [
  { id: 'h1', maHs: 'HSGIA001', hoTen: 'Trần Thị Bé', maCaNhan: '4826' },
  { id: 'h2', maHs: 'HSGIA002', hoTen: 'Lò Văn An', maCaNhan: '1357' },
  { id: 'h3', maHs: 'HSGIA003', hoTen: 'Nguyễn Văn Chưa', maCaNhan: '2468' },
];
const bai = (x: Partial<BaiLamDoc> & { hsId: string }) =>
  ({ id: 'ca1_' + x.hsId, caId: 'ca1', baiLam: {}, trangThai: 'da_nop', chamLuc: 1, diem: 3, diemToiDa: 4, nopLuc: null, ...x }) as BaiLamDoc & { id: string };

describe('bảng điểm', () => {
  it('đủ học sinh của lớp, xếp theo số báo danh (thứ tự danh sách lớp), quy thang 10, không có mã cá nhân', () => {
    const b = bangDiem(hs, [bai({ hsId: 'h1' }), bai({ hsId: 'h2', trangThai: 'dang_lam', chamLuc: null })]);
    expect(b[0]).toEqual(['STT', 'Mã HS', 'Họ và tên', 'Trạng thái', 'Điểm (thang 10)', 'Điểm thô', 'Nộp lúc']);
    expect(b.slice(1).map((d) => d.slice(0, 6))).toEqual([
      [1, 'HSGIA001', 'Trần Thị Bé', 'Đã nộp', 7.5, 3],
      [2, 'HSGIA002', 'Lò Văn An', 'Chưa nộp', null, null],
      [3, 'HSGIA003', 'Nguyễn Văn Chưa', 'Không thi', null, null],
    ]);
    expect(JSON.stringify(b)).not.toMatch(/4826|1357|2468/);
  });
  it('đề có tự luận/thực hành: không quy thang 10, có cột trống cho giáo viên ghi điểm phần còn lại', () => {
    const b = bangDiem(hs.slice(0, 1), [bai({ hsId: 'h1', diem: 5.5, diemToiDa: 7 })], 3);
    expect(b[0].slice(4, 6)).toEqual(['Điểm trên máy (tối đa 7)', 'Tự luận/Thực hành (tối đa 3, giáo viên ghi)']);
    expect(b[1].slice(3, 6)).toEqual(['Đã nộp', 5.5, null]);
  });
  it('bài nộp nhưng chưa chấm thì không có điểm', () => {
    const b = bangDiem(hs.slice(0, 1), [bai({ hsId: 'h1', chamLuc: null, diem: null })]);
    expect(b[1].slice(3, 6)).toEqual(['Đã nộp, chưa chấm', null, null]);
  });
  it('tên tệp bỏ ký tự Windows cấm', () => {
    expect(tenTepCa({ ten: 'Đề 1/2: "KT" · 10A1', batDau: new Date(2026, 11, 6, 7, 5).getTime() })).toBe('Đề 1 2 KT · 10A1 06-12-2026 07h05.xlsx');
  });
});

describe('tệp xlsx và zip', () => {
  it('xlsx đủ phần, chữ được thoát XML, số ghi dạng số', () => {
    const t = unzipSync(taoXlsx('Bảng: điểm', [['Tên', 'Điểm'], ['A & <B>', 7.5], [null, 0]]));
    expect(Object.keys(t).sort()).toEqual(['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml']);
    const sheet = strFromU8(t['xl/worksheets/sheet1.xml']);
    expect(sheet).toContain('<c r="A2" t="inlineStr"><is><t xml:space="preserve">A &amp; &lt;B&gt;</t></is></c>');
    expect(sheet).toContain('<c r="B2"><v>7.5</v></c>');
    expect(sheet).toContain('<row r="3"><c r="B3"><v>0</v></c></row>');
    expect(sheet).toContain('<c r="A1" s="1" t="inlineStr">');
    expect(strFromU8(t['xl/workbook.xml'])).toContain('name="Bảng  điểm"');
  });
  it('có dòng đầu trang: gộp ô hết bề ngang bảng, bảng lùi xuống dưới một dòng trống; kẻ khung cả ô trống', () => {
    const t = unzipSync(taoXlsx('Số báo danh', [['STT', 'SBD', 'Họ tên'], [1, null, 'An']], [], { tieuDe: ['DANH SÁCH', 'Lớp 8A'], khung: true }));
    const sheet = strFromU8(t['xl/worksheets/sheet1.xml']);
    expect(sheet).toContain('<row r="1"><c r="A1" s="2" t="inlineStr"><is><t xml:space="preserve">DANH SÁCH</t>');
    expect(sheet).toContain('<row r="2"><c r="A2" s="3" t="inlineStr">');
    expect(sheet).not.toContain('<row r="3">');
    expect(sheet).toContain('<c r="A4" s="5" t="inlineStr">');
    expect(sheet).toContain('<c r="B5" s="4"/>');
    expect(sheet).toContain('<mergeCells count="2"><mergeCell ref="A1:C1"/><mergeCell ref="A2:C2"/></mergeCells>');
  });
  it('zip giữ tên tiếng Việt, tên trùng thì đánh số', () => {
    const t = unzipSync(taoZip([{ ten: 'Kiểm tra 10A1.xlsx', duLieu: new Uint8Array([1]) }, { ten: 'Kiểm tra 10A1.xlsx', duLieu: new Uint8Array([2]) }]));
    expect(Object.keys(t)).toEqual(['Kiểm tra 10A1.xlsx', 'Kiểm tra 10A1 (2).xlsx']);
  });
});

describe('danh sách số báo danh', () => {
  it('STT, SBD, họ tên đúng thứ tự đưa vào; không có mã cá nhân', () => {
    const b = bangSbd(hs);
    expect(b).toEqual([
      ['STT', 'Số báo danh', 'Họ và tên'],
      [1, 'HSGIA001', 'Trần Thị Bé'],
      [2, 'HSGIA002', 'Lò Văn An'],
      [3, 'HSGIA003', 'Nguyễn Văn Chưa'],
    ]);
    expect(JSON.stringify(b)).not.toMatch(/4826|1357|2468/);
  });
});

describe('đọc file Excel', () => {
  const ab = (u: Uint8Array) => u.slice().buffer;
  it('đọc lại file mẫu tạo lớp: dòng đầu trang, tiêu đề cột, ô trống', () => {
    const bang = docXlsx(ab(taoXlsx('Danh sách lớp', bangMauLop().slice(0, 3), [], { tieuDe: ['DANH SÁCH HỌC SINH'], khung: true })));
    expect(bang[0]).toEqual(['DANH SÁCH HỌC SINH']);
    expect(bang[1]).toEqual([]);
    expect(bang[2]).toEqual(['STT', 'Số báo danh', 'Họ và tên']);
    expect(bang[3]).toEqual(['1', '', '']);
  });
  it('file lưu từ Excel: chữ dùng chung (sharedStrings, nhiều định dạng), số, trang tính đầu theo workbook', () => {
    const tep = {
      'xl/workbook.xml': '<workbook xmlns:r="r"><sheets><sheet name="Lớp" sheetId="1" r:id="rId3"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId3" Target="worksheets/sheet2.xml"/></Relationships>',
      'xl/sharedStrings.xml': '<sst><si><t>Họ và tên</t></si><si><r><t>Nguyễn </t></r><r><rPr><b/></rPr><t>Minh &amp; Anh</t></r><rPh><t>x</t></rPh></si></sst>',
      'xl/worksheets/sheet2.xml': '<worksheet><sheetData><row r="2"><c r="B2" t="s"><v>0</v></c></row><row r="3"><c r="A3"><v>15</v></c><c r="B3" t="s"><v>1</v></c></row></sheetData></worksheet>',
    };
    const u = zipSync(Object.fromEntries(Object.entries(tep).map(([k, v]) => [k, strToU8(v)])));
    expect(docXlsx(ab(u))).toEqual([[], ['', 'Họ và tên'], ['15', 'Nguyễn Minh & Anh']]);
  });
  it('không phải .xlsx thì báo lỗi tiếng Việt', () => {
    expect(() => docXlsx(new Uint8Array([1, 2, 3]).buffer)).toThrow(/xlsx/);
  });
});
