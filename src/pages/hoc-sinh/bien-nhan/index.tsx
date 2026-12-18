// Biên nhận nộp bài: chỉ hiện khi máy chủ đã xác nhận. Điểm chỉ có khi giáo viên bật "cho xem điểm" và đã chấm.
import { useEffect } from 'react';
import type { BienNhan } from '../../../features/lam-bai';
import { PhanNgoaiMay, type CauNgoaiMay } from '../NgoaiMay';

/** `ngoaiMay`: câu tự luận / thực hành còn phải làm ngoài phần mềm thi, hiện ngay dưới biên nhận để học sinh làm theo. */
export function BienNhanBai({ bn, hoTen, ngoaiMay = [], onMoi }: { bn: BienNhan; hoTen?: string; ngoaiMay?: CauNgoaiMay[]; onMoi(): void }) {
  useEffect(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }, []);
  return (
    <>
    <div className="card narrow" style={{ textAlign: 'center' }}>
      <h1>{ngoaiMay.length ? 'Đã nộp bài trên máy' : 'Đã nộp bài'}</h1>
      <div className="receipt">
        {hoTen && <div><span>Học sinh</span><b>{hoTen}</b></div>}
        <div><span>Mã biên nhận</span><b>{bn.bienNhan}</b></div>
        {bn.soCauDaLam >= 0 && <div><span>Số câu đã làm</span><b>{bn.soCauDaLam}</b></div>}
        {bn.nopLuc > 0 && <div><span>Giờ nộp</span><b>{new Date(bn.nopLuc).toLocaleTimeString('vi-VN')}</b></div>}
        {bn.diem !== undefined && bn.diemToiDa !== undefined && <div><span>{ngoaiMay.length ? 'Điểm phần trên máy' : 'Điểm'}</span><b>{bn.diem}/{bn.diemToiDa}</b></div>}
      </div>
      <p className="sub">Ghi lại mã biên nhận nếu thầy cô yêu cầu.</p>
      <button type="button" className="btn" onClick={onMoi}>Về màn vào phòng</button>
    </div>
    {ngoaiMay.length > 0 && (
      <div className="card narrow bien-nhan-nm">
        <PhanNgoaiMay ds={ngoaiMay} sauNop />
      </div>
    )}
    </>
  );
}
