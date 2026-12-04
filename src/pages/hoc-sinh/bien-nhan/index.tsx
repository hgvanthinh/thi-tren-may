// Biên nhận nộp bài: chỉ hiện khi máy chủ đã xác nhận. Điểm chỉ có khi giáo viên bật "cho xem điểm" và đã chấm.
import { useEffect } from 'react';
import type { BienNhan } from '../../../features/lam-bai';

export function BienNhanBai({ bn, hoTen, onMoi }: { bn: BienNhan; hoTen?: string; onMoi(): void }) {
  useEffect(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
  }, []);
  return (
    <div className="card narrow" style={{ textAlign: 'center' }}>
      <h1>Đã nộp bài</h1>
      <div className="receipt">
        {hoTen && <div><span>Học sinh</span><b>{hoTen}</b></div>}
        <div><span>Mã biên nhận</span><b>{bn.bienNhan}</b></div>
        {bn.soCauDaLam >= 0 && <div><span>Số câu đã làm</span><b>{bn.soCauDaLam}</b></div>}
        {bn.nopLuc > 0 && <div><span>Giờ nộp</span><b>{new Date(bn.nopLuc).toLocaleTimeString('vi-VN')}</b></div>}
        {bn.diem !== undefined && bn.diemToiDa !== undefined && <div><span>Điểm</span><b>{bn.diem}/{bn.diemToiDa}</b></div>}
      </div>
      <p className="sub">Ghi lại mã biên nhận nếu thầy cô yêu cầu.</p>
      <button type="button" className="btn" onClick={onMoi}>Về màn vào phòng</button>
    </div>
  );
}
