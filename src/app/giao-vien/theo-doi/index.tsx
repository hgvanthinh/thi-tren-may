// Trang Theo dõi phòng thi: hỏi bản tóm tắt mỗi 10 giây (không realtime), sơ đồ ghế, mở khoá, kết thúc ca.
import { useCallback, useEffect, useState } from 'react';
import { goiRpc } from '../../../dung-chung/supabase';
import { cauLoi } from '../../../dung-chung/loi';
import { HopXacNhan, baoNhanh } from '../../../dung-chung/giao-dien';
import { THEO_DOI_MOI_GIAY } from '../../../dung-chung/hang-so';
import { trangThaiGhe, demTheoLop, type DongTomTat } from '../../../modules/theo-doi';

interface TomTat {
  gio_may_chu: string;
  han_nop: string;
  trang_thai_ca: 'mo' | 'ket_thuc';
  ma_phong: string;
  ten: string;
  so_cau: number;
  hoc_sinh: DongTomTat[];
}

type Viec = { loai: 'mo'; dong: DongTomTat; doiMay: boolean } | { loai: 'ket_thuc' };

export function TrangTheoDoi({ caId }: { caId?: string }) {
  const [tt, setTt] = useState<TomTat>();
  const [loi, setLoi] = useState('');
  const [viec, setViec] = useState<Viec>();
  const [dangLam, setDangLam] = useState(false);

  const tai = useCallback(async () => {
    if (!caId) return;
    try {
      setTt(await goiRpc<TomTat>('tom_tat_ca', { p_ca: caId }));
      setLoi('');
    } catch (e) {
      setLoi(cauLoi(e));
    }
  }, [caId]);
  useEffect(() => {
    tai();
    const t = setInterval(() => !document.hidden && tai(), THEO_DOI_MOI_GIAY * 1000);
    return () => clearInterval(t);
  }, [tai]);

  if (!caId) return <div className="card"><h1>Theo dõi phòng thi</h1><p className="sub">Chọn một ca ở trang "Mở ca thi".</p></div>;
  if (!tt) return <div className="card">{loi ? <p className="err">{loi}</p> : <p className="sub">Đang tải…</p>}</div>;

  const dem = demTheoLop(tt.hoc_sinh, tt.so_cau);
  const conPhut = Math.max(0, Math.ceil((Date.parse(tt.han_nop) - Date.parse(tt.gio_may_chu)) / 60000));
  const lam = async () => {
    if (!viec) return;
    setDangLam(true);
    try {
      if (viec.loai === 'mo') await goiRpc('mo_khoa', { p_bai: viec.dong.bai_id, p_doi_may: viec.doiMay });
      else baoNhanh(`Đã kết thúc ca, chốt ${await goiRpc<number>('ket_thuc_ca', { p_ca: caId })} bài đang làm`);
      await tai();
    } catch (e) {
      baoNhanh(cauLoi(e));
    }
    setDangLam(false);
    setViec(undefined);
  };

  return (
    <>
      <div className="card">
        <div className="head">
          <div>
            <h1>Phòng {tt.ma_phong}</h1>
            <p className="sub">
              {tt.ten} · {tt.trang_thai_ca === 'mo' ? `còn khoảng ${conPhut} phút` : 'đã kết thúc'} · tự cập nhật {THEO_DOI_MOI_GIAY} giây/lần
              {loi && <span className="err"> · {loi}</span>}
            </p>
          </div>
          <div className="row">
            <a className="btn" href={'#ket-qua/' + caId}>Xem điểm</a>
            {tt.trang_thai_ca === 'mo' && (
              <button type="button" className="btn p" onClick={() => setViec({ loai: 'ket_thuc' })}>Kết thúc ca</button>
            )}
          </div>
        </div>
        <div className="stats">
          <div className="stat doing"><b>{dem.doing}</b><span>Đang làm</span></div>
          <div className="stat done"><b>{dem.done}</b><span>Đã nộp</span></div>
          <div className="stat pend"><b>{dem.pend + dem.wait}</b><span>Bị khoá / chưa vào</span></div>
          <div className="stat off"><b>{dem.off + dem.sync}</b><span>Mất kết nối, bài vẫn lưu</span></div>
          <div className="stat lv"><b>{dem.roi}</b><span>Có rời màn hình</span></div>
        </div>
        <div className="lab">
          {tt.hoc_sinh.map((d, i) => {
            const g = trangThaiGhe(d, tt.so_cau);
            const coBai = !!d.bai_id && d.trang_thai !== 'da_nop' && tt.trang_thai_ca === 'mo';
            return (
              <div key={d.hoc_sinh_id} className={'seat ' + g.lop}>
                <div className="scr" />
                <div className="in">
                  <div className="m">
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {d.roi_man_hinh > 0 && <span className="lv">rời {d.roi_man_hinh}</span>}
                  </div>
                  <div className="n" title={d.ho_ten}>{d.ho_ten}</div>
                  <div className="s">{g.nhan}</div>
                  <div className="bar"><i style={{ width: `${tt.so_cau ? (d.so_cau / tt.so_cau) * 100 : 0}%` }} /></div>
                  {coBai && (
                    <div className="row" style={{ marginTop: 6 }}>
                      {g.coTheMoKhoa && (
                        <button type="button" className="btn sm p" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: false })}>Mở khoá</button>
                      )}
                      <button type="button" className="btn sm" onClick={() => setViec({ loai: 'mo', dong: d, doiMay: true })}>Cho đổi máy</button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {viec && (
        <HopXacNhan
          tieuDe={viec.loai === 'ket_thuc' ? 'Kết thúc ca thi?' : viec.doiMay ? `Cho ${viec.dong.ho_ten} đổi máy?` : `Mở khoá cho ${viec.dong.ho_ten}?`}
          nutDongY={viec.loai === 'ket_thuc' ? 'Kết thúc ca' : viec.doiMay ? 'Cho đổi máy' : 'Mở khoá'}
          dangLam={dangLam}
          onHuy={() => setViec(undefined)}
          onDongY={lam}
        >
          <p>
            {viec.loai === 'ket_thuc'
              ? 'Bài đang làm được chốt bằng lần lưu gần nhất. Máy chưa gửi được sẽ hiện "Chờ máy gửi bài" và còn 5 phút để gửi.'
              : viec.doiMay
                ? 'Em vào lại trên máy mới bằng mã cá nhân; bài đã gửi lên máy chủ được giữ. Máy cũ không gửi bài được nữa.'
                : 'Em làm tiếp trên máy đang dùng, bài giữ nguyên. Việc mở khoá được ghi nhật ký.'}
          </p>
        </HopXacNhan>
      )}
    </>
  );
}
