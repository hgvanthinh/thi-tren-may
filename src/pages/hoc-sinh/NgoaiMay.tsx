// Câu tự luận / thực hành học sinh làm ngoài phần mềm thi: hiện ở cuối bài và trên biên nhận sau khi nộp, kèm ghi chú nổi bật.
import type { CauHocSinh } from '../../core/types/deThi';
import { layDangCauClient } from '../../question-types/registry.client';
import { ChuCongThuc } from '../../core/utils/ChuCongThuc';

export interface CauNgoaiMay {
  stt: number;
  cau: CauHocSinh;
}

const so = (x: number) => String(x).replace('.', ',');

/** `sauNop`: đã nộp phần trên máy, giờ làm tiếp các câu này. */
export function PhanNgoaiMay({ ds, sauNop }: { ds: CauNgoaiMay[]; sauNop?: boolean }) {
  const coMayTinh = ds.some((c) => (c.cau.pub as { noi_lam?: string }).noi_lam === 'may_tinh');
  return (
    <div className="nm-phan">
      <div className="nm-bao">
        <b>{sauNop ? 'Tiếp theo: phần tự luận / thực hành' : 'Phần tự luận / thực hành: KHÔNG làm trên phần mềm thi'}</b>
        <span>
          {sauNop ? 'Bài trên phần mềm thi đã nộp xong. Làm các câu dưới đây theo đúng ghi chú của từng câu.' : 'Các câu dưới đây không có ô trả lời. Làm theo ghi chú của từng câu.'}{' '}
          Thầy cô chấm phần này riêng.
        </span>
        {coMayTinh && !sauNop && (
          <span>
            Câu làm trên máy tính: <b>nộp bài trên phần mềm thi trước</b>, rồi mới mở phần mềm khác (mở trước sẽ bị tính là rời màn hình thi). Nộp xong, màn hình vẫn hiện các câu này để em làm theo.
          </span>
        )}
      </div>
      {ds.map(({ stt, cau }) => {
        const dang = layDangCauClient(cau.type);
        return (
          <div className="nm-cau" key={cau.id}>
            <div className="qhd">
              <b>Câu {stt} <small>({so(cau.diem)} điểm)</small></b>
            </div>
            <p className="q" style={{ whiteSpace: 'pre-wrap' }}><ChuCongThuc chu={(cau.pub as { de?: string }).de ?? ''} /></p>
            {dang && <dang.HienThi pub={cau.pub} ans={undefined} onChange={() => undefined} khoa />}
          </div>
        );
      })}
    </div>
  );
}
