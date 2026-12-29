import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { docDocx, docXml } from './docDocx';
import { tachDe, docDapAn } from './tachDe';
import { taoFileMau } from './fileMau';
import { ganAnh } from './docFile';
import type { DongWord } from './docDocx';

const dong = (text: string, noi = ''): DongWord => ({ text, dau: [...text].map((_, i) => (noi && text.indexOf(noi) <= i && i < text.indexOf(noi) + noi.length ? 1 : 0)), bang: false, hinh: false });
const bang = (...o: string[]): DongWord => ({ text: o.join('\t'), dau: [], bang: true, hinh: false });
const cau = (r: ReturnType<typeof tachDe>) => r.noiDung.nhom.flatMap((n) => n.cau);

describe('tachDe', () => {
  it('trắc nghiệm có phương án xuống dòng + đáp án cuối đề', () => {
    const r = tachDe([
      dong('Choose the best answer.'),
      dong('Câu 1. She ___ to school every day.'), dong('A. go'), dong('B. goes'), dong('C. going'), dong('D. gone'),
      dong('Câu 2: I live ___ Ha Noi.'), dong('A. on B. in C. at D. of'),
      dong('ĐÁP ÁN'), dong('1. B  2. B'),
    ]);
    expect(r.canhBao).toEqual([]);
    const c = cau(r);
    expect(c.map((x) => [x.type, x.dung])).toEqual([['trac-nghiem', 1], ['trac-nghiem', 1]]);
    expect(c[1].phuong_an).toEqual(['on', 'in', 'at', 'of']);
    expect(c[0].de).toBe('She ___ to school every day.');
  });
  it('đáp án tô ngay tại phương án; không có gì thì báo', () => {
    const co = tachDe([dong('1. 2 + 2 = ?'), dong('A. 3'), dong('B. 4', 'B. 4'), dong('C. 5')]);
    expect(cau(co)[0].dung).toBe(1);
    const khong = tachDe([dong('1. Hello?'), dong('A. a'), dong('B. b')]);
    expect(khong.canhBao.join(' ')).toContain('không thấy đáp án');
    expect(cau(khong)[0].dung).toBe(-1);
  });
  it('dấu * trước phương án đúng', () => {
    expect(cau(tachDe([dong('1. Q?'), dong('A. x'), dong('*B. y'), dong('C. z')]))[0].dung).toBe(1);
  });
  it('đúng/sai và trả lời ngắn lấy đáp án từ bảng', () => {
    const r = tachDe([
      dong('Câu 1. Read and decide.'), dong('a) Cats fly.'), dong('b) Dogs bark.'), dong('c) Fish swim.'), dong('d) Birds swim only.'),
      dong('Câu 2. Fill in: He ___ (be) a teacher.'),
      dong('ĐÁP ÁN'), dong('Câu 1: a-S, b-Đ, c-Đ, d-S'), dong('Câu 2: is / is a'),
    ]);
    const c = cau(r);
    expect(c[0]).toMatchObject({ type: 'dung-sai', dung: [false, true, true, false] });
    expect(c[1]).toMatchObject({ type: 'tra-loi-ngan', dap_an: ['is', 'is a'] });
    expect(r.canhBao).toEqual([]);
  });
  it('trả lời ngắn kiểu file giaoviendoimoi.com: đáp án ghi thành một dòng "A. ..." dưới câu', () => {
    const khongBang = tachDe([dong('Câu 15. Bộ phận nào là "bộ não" của máy tính?'), dong('A. CPU')]);
    expect(khongBang.canhBao).toEqual([]);
    expect(cau(khongBang)[0]).toMatchObject({ type: 'tra-loi-ngan', de: 'Bộ phận nào là "bộ não" của máy tính?', dap_an: ['CPU'] });
    const coBang = tachDe([dong('Câu 16. Phần mềm lắp mạch điện ảo?'), dong('A. PhET'), dong('ĐÁP ÁN'), bang('Câu', '16'), bang('Đáp án', 'PhET')]);
    expect(coBang.canhBao).toEqual([]);
    expect(cau(coBang)[0]).toMatchObject({ type: 'tra-loi-ngan', dap_an: ['PhET'] });
  });
  it('mỗi phần đánh số lại từ Câu 1, đáp án cuối đề chia theo phần; dòng chỉ có hình vẫn được nhắc', () => {
    const hinh: DongWord = { text: '', dau: [], bang: false, hinh: true };
    const r = tachDe([
      dong('PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN'),
      dong('Câu 1. Q1?'), dong('A. a\tB. b\tC. c\tD. d'),
      dong('Câu 2. Q2?'), hinh, dong('A. a\tB. b\tC. c\tD. d'),
      dong('PHẦN II. TRẮC NGHIỆM ĐÚNG SAI'),
      dong('Câu 1. Xét các ý.'), dong('a) x'), dong('b) y'), dong('c) z'), dong('d) t'),
      dong('PHẦN III. TRẢ LỜI NGẮN'),
      dong('Câu 1. Tính 4 + 5.'),
      dong('ĐÁP ÁN'),
      dong('PHẦN I.'), bang('Câu', '1', '2'), bang('Đáp án', 'C', 'A'),
      dong('PHẦN II.'), dong('Câu 1: a-Đ, b-S, c-Đ, d-S'),
      dong('PHẦN III.'), dong('Câu 1. 9'),
    ]);
    expect(cau(r).map((c) => [c.type, c.dung ?? c.dap_an])).toEqual([
      ['trac-nghiem', 2], ['trac-nghiem', 0], ['dung-sai', [true, false, true, false]], ['tra-loi-ngan', ['9']],
    ]);
    expect(r.canhBao).toEqual([expect.stringContaining('Câu 2: có hình ảnh')]);
  });
  it('file nhiều mã đề: chỉ lấy đề đầu, có dòng nhắc', () => {
    const r = tachDe([
      bang('TRƯỜNG THCS MẪU ──── ĐỀ SỐ 1', 'KIỂM TRA CUỐI HỌC KÌ I Thời gian làm bài: 45 phút'),
      dong('Câu 1. Q1?'), dong('A. a\tB. b'),
      dong('ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM'), dong('1. B'),
      bang('TRƯỜNG THCS MẪU ──── ĐỀ SỐ 2', 'KIỂM TRA CUỐI HỌC KÌ I Thời gian làm bài: 45 phút'),
      dong('Câu 1. Q1 đảo?'), dong('A. b\tB. a'),
      dong('ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM'), dong('1. A'),
    ]);
    expect(r.soCau).toBe(1);
    expect(cau(r)[0]).toMatchObject({ de: 'Q1?', dung: 1 });
    expect(r.canhBao).toEqual([expect.stringContaining('em chỉ lấy Đề số 1')]);
  });
  it('bảng đáp án theo mã đề và hướng dẫn chấm không bị coi là đề thứ hai', () => {
    const r = tachDe([
      dong('Mã đề 101'), dong('Câu 1. Q1?'), dong('A. a\tB. b'), dong('Câu 2. Giải thích vì sao?'),
      dong('ĐÁP ÁN'), bang('Mã đề', '101', '102'), bang('1', 'B', 'A'),
      dong('Câu 1. B'), dong('Câu 2 (1 điểm). Học sinh trình bày được lí do, nêu ví dụ minh hoạ.'),
    ]);
    expect(r.canhBao.join(' ')).not.toContain('nhiều mã đề');
  });
  it('đoạn đọc dài thành ngữ liệu của các câu sau nó', () => {
    const doan = 'Mai is a student. '.repeat(10);
    const r = tachDe([dong('1. Q1?'), dong('A. a'), dong('B. b'), dong(doan), dong('2. Who is Mai?'), dong('A. a'), dong('B. b'), dong('ĐÁP ÁN'), dong('1. A 2. B')]);
    expect(r.noiDung.nhom).toHaveLength(2);
    expect(r.noiDung.nhom[1].ngu_lieu?.text).toContain('Mai is a student');
    expect(r.noiDung.nhom[1].cau).toHaveLength(1);
  });
  it('đáp án dạng bảng hai hàng và bảng cặp', () => {
    expect([...docDapAn([bang('Câu', '1', '2', '3'), bang('Đáp án', 'A', 'C', 'B')])]).toEqual([[1, 'A'], [2, 'C'], [3, 'B']]);
    expect([...docDapAn([bang('1', 'A', '2', 'D')])]).toEqual([[1, 'A'], [2, 'D']]);
  });
  it('file không có câu nào thì báo rõ', () => {
    const r = tachDe([dong('Xin chào')], true);
    expect(r.soCau).toBe(0);
    expect(r.canhBao[0]).toContain('đánh số tự động');
  });
});

describe('docDocx', () => {
  const p = (...runs: string[]) => `<w:p>${runs.join('')}</w:p>`;
  const r = (t: string, rpr = '') => `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space="preserve">${t}</w:t></w:r>`;
  const tai = (body: string) => {
    const xml = `<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`;
    return docDocx(zipSync({ 'word/document.xml': strToU8(xml) }).buffer as ArrayBuffer);
  };
  it('đọc chữ, gạch chân, màu đỏ, in đậm, bảng', () => {
    const k = tai(
      p(r('Câu 1. Q &amp; A')) + p(r('A. x')) + p(r('B. y', '<w:u w:val="single"/>')) + p(r('C. z', '<w:color w:val="FF0000"/>')) + p(r('D. w', '<w:b/><w:color w:val="000000"/>')) +
        '<w:tbl><w:tr><w:tc>' + p(r('1')) + '</w:tc><w:tc>' + p(r('B')) + '</w:tc></w:tr></w:tbl>',
    );
    expect(k.dong.map((d) => d.text)).toEqual(['Câu 1. Q & A', 'A. x', 'B. y', 'C. z', 'D. w', '1\tB']);
    expect(k.dong[2].dau.every((x) => x === 1)).toBe(true);
    expect(k.dong[3].dau[0]).toBe(1);
    expect(k.dong[4].dau[0]).toBe(2);
    expect(k.dong[5].bang).toBe(true);
  });
  it('xuống dòng mềm tách dòng; hình báo cờ; không phải docx thì báo lỗi tiếng Việt', () => {
    const k = docXml(`<w:p><w:r><w:t>A. x</w:t><w:br/><w:t>B. y</w:t></w:r><w:r><w:drawing/></w:r></w:p>`);
    expect(k.dong.map((d) => d.text)).toEqual(['A. x', 'B. y']);
    expect(k.dong[1].hinh).toBe(true);
    expect(() => docDocx(new ArrayBuffer(10))).toThrow(/\.docx/);
  });
  it('đọc trọn đề qua docx giả', () => {
    const k = tai(p(r('1. Q?')) + p(r('A. a')) + p(r('B. b', '<w:u w:val="single"/>')));
    expect(cau(tachDe(k.dong))[0].dung).toBe(1);
  });

  const hinh = (rId: string, them = '') =>
    `<w:r><w:drawing><wp:inline><wp:extent cx="952500" cy="476250"/><a:graphic><a:graphicData><pic:pic><pic:blipFill><a:blip r:embed="${rId}"/></pic:blipFill>${them}</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  const taiCoHinh = (body: string, media: Record<string, Uint8Array>) =>
    docDocx(
      zipSync({
        'word/document.xml': strToU8(`<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`),
        'word/_rels/document.xml.rels': strToU8(
          '<Relationships>' + Object.keys(media).map((t, i) => `<Relationship Id="rId${i + 1}" Type="…/image" Target="media/${t}"/>`).join('') + '</Relationships>',
        ),
        ...Object.fromEntries(Object.entries(media).map(([t, b]) => [`word/media/${t}`, b])),
      }).buffer as ArrayBuffer,
    );
  it('hình Insert → Picture: thành thẻ <img> tạm kèm cỡ (px); hình lặp lại dùng chung; EMF và nhóm hình chỉ báo cờ', () => {
    const png = new Uint8Array([137, 80, 78, 71]);
    const k = taiCoHinh(
      p(r('Câu 1. Hình bên.')) + p(hinh('rId1')) + p(r('A. '), hinh('rId1')) + p(hinh('rId2')) + p(hinh('rId1', '<a:blip r:embed="rId1"/>')),
      { 'image1.png': png, 'image2.emf': new Uint8Array([1]) },
    );
    expect(k.dong.map((d) => [d.text, d.hinh])).toEqual([
      ['Câu 1. Hình bên.', false],
      ['<img src="anh:1" width="100" height="50">', false],
      ['A. <img src="anh:1" width="100" height="50">', false],
      ['', true],
      ['', true],
    ]);
    expect(k.anh).toEqual([{ ma: 'anh:1', du: png, loai: 'image/png' }]);
  });
  it('bản dự phòng <mc:Fallback> của hình không bị đọc hai lần', () => {
    const k = taiCoHinh(p(`<mc:AlternateContent><mc:Choice>${hinh('rId1')}</mc:Choice><mc:Fallback>${hinh('rId1')}</mc:Fallback></mc:AlternateContent>`), { 'a.png': new Uint8Array([1]) });
    expect(k.dong.map((d) => d.text)).toEqual(['<img src="anh:1" width="100" height="50">']);
  });
});

describe('hình trong đề', () => {
  const URL_ANH = 'https://firebasestorage.googleapis.com/v0/b/thi-tren-may.firebasestorage.app/o/anh%2FgvA%2F' + 'a'.repeat(32) + '.png?alt=media&token=12345678-1234-1234-1234-123456789abc';
  it('đổi thẻ tạm thành địa chỉ đã tải; hình tải lỗi thì bỏ thẻ', () => {
    const nd = { nhom: [{ ngu_lieu: null, cau: [{ id: 'q1', type: 'trac-nghiem', diem: 1, de: 'Xem <img src="anh:1" width="10" height="5"> và <img src="anh:2">', phuong_an: ['<img src="anh:1">', 'b'] }] }] };
    const kq = ganAnh(nd, new Map([['anh:1', URL_ANH]]));
    expect(kq.nhom[0].cau[0].de).toBe(`Xem <img src="${URL_ANH}" width="10" height="5"> và `);
    expect(kq.nhom[0].cau[0].phuong_an).toEqual([`<img src="${URL_ANH}">`, 'b']);
  });
  it('tachDe giữ thẻ hình trong câu hỏi và phương án, không báo "chưa đọc được"', () => {
    const r = tachDe([dong('Câu 1. Hình nào?'), dong('<img src="anh:1" width="100" height="50">'), dong('A. <img src="anh:2">\tB. Không')]);
    expect(cau(r)[0]).toMatchObject({ de: 'Hình nào?\n<img src="anh:1" width="100" height="50">', phuong_an: ['<img src="anh:2">', 'Không'] });
    expect(r.canhBao.join(' ')).not.toContain('hình');
  });
});

describe('file Word của giaoviendoimoi.com (HTML nhúng altChunk)', () => {
  const RED = '<span style="color: #dc2626;"><strong>';
  const nhan = (x: string, dung = false) => (dung ? `${RED}${x}</strong></span>` : `<strong>${x}</strong>`);
  const HTML = `<html xmlns:m="http://schemas.microsoft.com/office/2004/12/omml"><head><meta charset="utf-8"><style>p { color: #dc2626; }</style></head><body>
<h2>PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn</h2>
<p>Thí sinh trả lời từ câu 1 đến câu 2.</p>
<p><strong>Câu 1.</strong> Nghiệm của phương trình <!--[if gte msEquation 12]><m:oMath><m:r>x</m:r></m:oMath><![endif]--><![if !msEquation]>$x^2 - 4 = 0$<![endif]> là</p>
<p style="tab-stops:120.5pt 241pt 361.4pt">${nhan('A.')} 4<span style="mso-tab-count:1">&nbsp;</span>${nhan('B.', true)} ±2<span style="mso-tab-count:1">&nbsp;</span>${nhan('C.')} 2<span style="mso-tab-count:1">&nbsp;</span>${nhan('D.')} −2</p>
<p><strong>Câu 2.</strong> Máy tính thế hệ thứ 3. dùng linh kiện nào?</p>
<p>${nhan('A.')} Đèn điện tử</p><p>${nhan('B.')} Bóng bán dẫn</p><p>${nhan('C.', true)} Mạch tích hợp</p><p>${nhan('D.')} Vi xử lý</p>
<h2>PHẦN II. Câu trắc nghiệm đúng sai</h2>
<p><strong>Câu 3.</strong> Cho đoạn thông tin: Hà Nội là thủ đô.</p>
<p>${nhan('a)', true)} Hà Nội là thủ đô.</p><p>${nhan('b)')} Hà Nội ở miền Nam.</p><p>${nhan('c)', true)} Hà Nội có sông Hồng.</p><p>${nhan('d)')} Hà Nội không có hồ.</p>
<h2>PHẦN III. Câu trắc nghiệm trả lời ngắn</h2>
<p><strong>Câu 4.</strong> Tính 2 + 3.</p>
<h2>PHẦN IV. Tự luận</h2>
<p><strong>Câu 5 (1,0 điểm).</strong> Trình bày cách làm.</p>
<p><img src="cid:img0"></p>
<h1>ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM</h1>
<table><tr><th>Câu</th><th>1</th><th>2</th></tr><tr><td>Đáp án</td><td>B</td><td>C</td></tr></table>
<p>Câu 3: a - Đ, b - S, c - Đ, d - S</p>
<p>Câu 4: 5</p>
<p>Câu 5: Nêu đủ các bước.</p>
</body></html>`;
  const mht = (html: string) => `MIME-Version: 1.0
Content-Type: multipart/related;
    type="text/html";
    boundary="----=mhtDocumentPart"

------=mhtDocumentPart
Content-Type: text/html;
    charset="utf-8"
Content-Transfer-Encoding: quoted-printable
Content-Location: file:///C:/fake/afchunk.htm

${html.replace(/=/g, '=3D')}

------=mhtDocumentPart--
`;
  const tai = (html: string) =>
    docDocx(
      zipSync({
        'word/document.xml': strToU8(`<?xml version="1.0"?><w:document><w:body><w:altChunk r:id="htmlChunk0"/><w:sectPr/></w:body></w:document>`),
        'word/_rels/document.xml.rels': strToU8(
          `<?xml version="1.0"?><Relationships><Relationship Id="htmlChunk0" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk" Target="/word/afchunk0.mht"/></Relationships>`,
        ),
        'word/afchunk0.mht': strToU8(mht(html)),
      }).buffer as ArrayBuffer,
    );

  it('đọc chữ trong khối HTML, bỏ head/style, phương án xếp cột tách bằng tab', () => {
    const { dong } = tai(HTML);
    const chu = dong.map((d) => d.text);
    expect(chu[0]).toBe('PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn');
    expect(chu).toContain('Câu 1. Nghiệm của phương trình $x^2 - 4 = 0$ là');
    expect(chu).toContain('A. 4\tB. ±2\tC. 2\tD. −2');
    expect(dong.find((d) => d.text.startsWith('Câu 1.'))?.hinh).toBe(true);
    expect(dong.filter((d) => d.bang).map((d) => d.text)).toEqual(['Câu\t1\t2', 'Đáp án\tB\tC']);
  });
  it('nhãn tô đỏ là đáp án; câu Tự luận thành câu làm trên giấy, lấy điểm ghi sau số câu', () => {
    const { dong } = tai(HTML);
    const r = tachDe(dong);
    const c = cau(r);
    expect(c.map((x) => x.type)).toEqual(['trac-nghiem', 'trac-nghiem', 'dung-sai', 'tra-loi-ngan', 'tu-luan']);
    expect(c[0]).toMatchObject({ phuong_an: ['4', '±2', '2', '−2'], dung: 1 });
    expect(c[1]).toMatchObject({ dung: 2, de: 'Máy tính thế hệ thứ 3. dùng linh kiện nào?' });
    expect(c[2]).toMatchObject({ dung: [true, false, true, false] });
    expect(c[3]).toMatchObject({ de: 'Tính 2 + 3.', dap_an: ['5'] });
    expect(c[4]).toMatchObject({ de: 'Trình bày cách làm.', noi_lam: 'giay', diem: 1 });
    expect(r.noiDung.nhom.at(-1)?.ten).toBe('Tự luận');
    expect(r.canhBao.join('\n')).toContain('Câu 1: có hình ảnh hoặc công thức em chưa đọc được');
  });
  it('chỉ tô nhãn, không có bảng đáp án vẫn nhận', () => {
    const { dong } = tai(HTML.replace(/<h1>ĐÁP ÁN[\s\S]*<\/body>/, '</body>'));
    const c = cau(tachDe(dong));
    expect(c[0].dung).toBe(1);
    expect(c[1].dung).toBe(2);
    expect(c[2].dung).toEqual([true, false, true, false]);
  });
  it('gạch chân nhãn (chế độ gạch chân của GVĐM) cũng nhận', () => {
    const { dong } = tai(HTML.replaceAll(RED, '<u><strong>').replaceAll('</strong></span>', '</strong></u>'));
    expect(cau(tachDe(dong))[1].dung).toBe(2);
  });
  it('tiêu đề đáp án dài vẫn nhận', () => {
    for (const t of ['ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM', 'Hướng dẫn chấm và biểu điểm', 'BẢNG ĐÁP ÁN', 'Đáp án và thang điểm'])
      expect(cau(tachDe([dong('Câu 1. Q?'), dong('A. a'), dong('B. b'), dong(t), dong('1. B')]))[0].dung).toBe(1);
  });
});

describe('file Word mẫu', () => {
  it('đọc lại được trọn: đủ trắc nghiệm, đúng/sai, trả lời ngắn và đáp án, không cảnh báo', () => {
    const b = taoFileMau();
    const r = tachDe(docDocx(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer).dong);
    expect(r.canhBao).toEqual([]);
    expect(r.noiDung.tieuDe).toMatchObject({ truong: 'TRƯỜNG THCS MẪU', mon: 'Môn: Tin học 7' });
    expect(r.noiDung.nhom.map((n) => n.ten)).toEqual(['TRẮC NGHIỆM NHIỀU LỰA CHỌN', 'TRẮC NGHIỆM ĐÚNG SAI', 'TRẢ LỜI NGẮN']);
    const c = cau(r);
    expect(c.map((x) => x.type)).toEqual(['trac-nghiem', 'trac-nghiem', 'trac-nghiem', 'dung-sai', 'tra-loi-ngan', 'tra-loi-ngan']);
    expect(c.slice(0, 3).map((x) => x.dung)).toEqual([2, 1, 1]);
    expect(c[1].phuong_an).toEqual(['.xlsx', '.docx', '.pptx', '.mp3']);
    expect(c[3].dung).toEqual([true, false, true, false]);
    expect(c[4].dap_an).toEqual(['1024']);
    expect(c[5].dap_an).toEqual(['Ctrl+C', 'Ctrl + C']);
  });
});

describe('docXml: chỉ số, ký hiệu, khung chữ', () => {
  const chay = (t: string, v = '') => `<w:r>${v && `<w:rPr><w:vertAlign w:val="${v}"/></w:rPr>`}<w:t>${t}</w:t></w:r>`;
  const chu = (x: string) => docXml(`<w:p>${x}</w:p>`).dong.map((d) => d.text);
  it('chỉ số trên, dưới không bị dính vào chữ; các đoạn liền nhau được nối', () => {
    expect(chu(chay('10') + chay('1', 'superscript') + chay('2', 'superscript'))).toEqual(['10<math><msup><mrow></mrow><mtext>12</mtext></msup></math>']);
    const k = docXml(`<w:p>${chay('H')}${chay('2', 'subscript')}${chay('O')}</w:p>`);
    expect(k.dong[0].text).toBe('H<math><msub><mrow></mrow><mtext>2</mtext></msub></math>O');
    expect(k.dong[0].dau).toHaveLength(k.dong[0].text.length);
  });
  it('ký hiệu chèn bằng Symbol và gạch nối không ngắt', () => {
    expect(chu(chay('30') + '<w:r><w:sym w:font="Symbol" w:char="F0B0"/></w:r>' + chay('twenty') + '<w:r><w:noBreakHyphen/></w:r>' + chay('one'))).toEqual(['30°twenty-one']);
    expect(docXml('<w:p><w:r><w:sym w:font="Webdings" w:char="F021"/></w:r><w:r><w:t>x</w:t></w:r></w:p>').dong[0].hinh).toBe(true);
  });
  it('khung chữ chỉ đọc một lần', () => {
    const khung = '<w:p><w:r><w:t>NO SMOKING</w:t></w:r></w:p>';
    const x = `<w:p><w:r><mc:AlternateContent><mc:Choice><w:drawing><w:txbxContent>${khung}</w:txbxContent></w:drawing></mc:Choice><mc:Fallback><w:pict><w:txbxContent>${khung}</w:txbxContent></w:pict></mc:Fallback></mc:AlternateContent></w:r></w:p>`;
    expect(docXml(x).dong.filter((d) => d.text === 'NO SMOKING')).toHaveLength(1);
  });
});

describe('trả lời ngắn: tách đáp án', () => {
  const dapAn = (s: string) => cau(tachDe([dong('Câu 1. Q?'), dong('ĐÁP ÁN'), dong(`Câu 1: ${s}`)]))[0].dap_an;
  it('phân số, ngày tháng không bị tách; các cách viết vẫn tách', () => {
    expect(dapAn('1/2')).toEqual(['1/2']);
    expect(dapAn('1/2 / 0,5')).toEqual(['1/2', '0,5']);
    expect(dapAn('colour/color')).toEqual(['colour', 'color']);
  });
  it('chỉ số dưới thành chữ gõ liền', () => {
    expect(dapAn('H<math><msub><mrow></mrow><mtext>2</mtext></msub></math>O')).toEqual(['H2O']);
  });
});
