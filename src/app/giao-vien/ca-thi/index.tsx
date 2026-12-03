// Trang Mở ca thi: chọn đề + lớp + cài đặt → hàm mo-ca đóng băng đề ở máy chủ, trả mã phòng.
import { useCallback, useEffect, useState } from 'react';
import { supabase, goiHamEdge } from '../../../dung-chung/supabase';
import { cauLoi, LoiApp } from '../../../dung-chung/loi';
import { HopXacNhan, TrangThaiTai } from '../../../dung-chung/giao-dien';
import { dsDe } from '../de';
import { dsLop } from '../lop';

interface Ca {
  id: string;
  ten: string;
  ma_phong: string;
  trang_thai: 'mo' | 'ket_thuc';
  han_nop: string;
}

async function dsCa(): Promise<Ca[]> {
  const { data, error } = await supabase.from('sessions').select('id, ten, ma_phong, trang_thai, han_nop').order('tao_luc', { ascending: false }).limit(30);
  if (error) throw new LoiApp('LOI_MAY_CHU');
  return data as Ca[];
}

export function TrangCaThi() {
  const [de, setDe] = useState<{ id: string; ten: string }[]>();
  const [lop, setLop] = useState<{ id: string; ten: string }[]>();
  const [ca, setCa] = useState<Ca[]>();
  const [loi, setLoi] = useState('');
  const [chon, setChon] = useState({ de: '', lop: '', phut: 45, khoaSau: 3, soLanNghe: 2, choXemDiem: false });
  const [hoi, setHoi] = useState(false);
  const [dangMo, setDangMo] = useState(false);
  const [moi, setMoi] = useState<{ ca: string; ma_phong: string }>();

  const tai = useCallback(() => {
    Promise.all([dsDe(), dsLop(), dsCa()]).then(([d, l, c]) => {
      setDe(d);
      setLop(l);
      setCa(c);
      setChon((x) => ({ ...x, de: x.de || d[0]?.id || '', lop: x.lop || l[0]?.id || '' }));
    }, (e) => setLoi(cauLoi(e)));
  }, []);
  useEffect(() => {
    tai();
  }, [tai]);

  const mo = async () => {
    setDangMo(true);
    try {
      const kq = await goiHamEdge<{ ca: string; ma_phong: string }>('mo-ca', {
        de: chon.de, lop: chon.lop, thoi_luong_phut: chon.phut, khoa_sau: chon.khoaSau, so_lan_nghe: chon.soLanNghe, cho_xem_diem: chon.choXemDiem,
      });
      setMoi(kq);
      tai();
    } catch (e) {
      setLoi(cauLoi(e));
    }
    setDangMo(false);
    setHoi(false);
  };

  return (
    <div className="split">
      <div className="card">
        <h1>Mở ca thi</h1>
        <TrangThaiTai dangTai={!de && !loi} loi={loi} trong={(de?.length === 0 || lop?.length === 0) && 'Cần có ít nhất một đề và một lớp trước.'}>
          <div className="grid" style={{ marginTop: 14 }}>
            <label className="f">
              Đề
              <select value={chon.de} onChange={(e) => setChon({ ...chon, de: e.target.value })}>
                {de?.map((d) => <option key={d.id} value={d.id}>{d.ten}</option>)}
              </select>
            </label>
            <label className="f">
              Lớp
              <select value={chon.lop} onChange={(e) => setChon({ ...chon, lop: e.target.value })}>
                {lop?.map((l) => <option key={l.id} value={l.id}>{l.ten}</option>)}
              </select>
            </label>
            <div className="grid g2">
              <label className="f">
                Thời gian (phút)
                <input type="number" min={5} max={240} value={chon.phut} onChange={(e) => setChon({ ...chon, phut: Number(e.target.value) })} />
              </label>
              <label className="f">
                Số lần được nghe
                <input type="number" min={0} max={5} value={chon.soLanNghe} onChange={(e) => setChon({ ...chon, soLanNghe: Number(e.target.value) })} />
              </label>
            </div>
            <fieldset>
              <legend>Học sinh rời màn hình</legend>
              <div className="seg">
                {[[3, 'Khoá sau 3 lần'], [5, 'Khoá sau 5 lần'], [0, 'Chỉ cảnh báo']].map(([v, t]) => (
                  <button type="button" key={v} aria-pressed={chon.khoaSau === v} onClick={() => setChon({ ...chon, khoaSau: v as number })}>
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="ck">
              <input type="checkbox" checked={chon.choXemDiem} onChange={(e) => setChon({ ...chon, choXemDiem: e.target.checked })} />
              Cho học sinh xem điểm sau khi nộp
            </label>
            <button type="button" className="btn p" disabled={!chon.de || !chon.lop || chon.phut < 5 || chon.phut > 240} onClick={() => setHoi(true)}>
              Mở ca thi
            </button>
          </div>
        </TrangThaiTai>
        {moi && (
          <div style={{ marginTop: 18, textAlign: 'center' }}>
            <p className="sub">Mã phòng (đọc cho học sinh, vào trang thi.html)</p>
            <div className="code">{moi.ma_phong}</div>
            <a className="btn p" style={{ marginTop: 12 }} href={'#theo-doi/' + moi.ca}>
              Mở theo dõi phòng thi
            </a>
          </div>
        )}
      </div>
      <div className="card">
        <h3>Các ca gần đây</h3>
        <TrangThaiTai dangTai={!ca && !loi} trong={ca?.length === 0 && 'Chưa có ca nào.'}>
          <div className="list">
            {ca?.map((c) => (
              <div key={c.id} className="item" style={{ cursor: 'default' }}>
                <span className="tag">{c.trang_thai === 'mo' ? 'Mở' : 'Xong'}</span>
                <div>
                  <b>{c.ten}</b>
                  <span className="sub">Mã phòng {c.ma_phong}</span>
                </div>
                <div className="row">
                  <a className="btn sm" href={'#theo-doi/' + c.id}>Theo dõi</a>
                  <a className="btn sm" href={'#ket-qua/' + c.id}>Điểm</a>
                </div>
              </div>
            ))}
          </div>
        </TrangThaiTai>
      </div>
      {hoi && (
        <HopXacNhan tieuDe="Mở ca thi?" nutDongY="Mở ca" dangLam={dangMo} onHuy={() => setHoi(false)} onDongY={mo}>
          <p>Đề sẽ được đóng băng: sửa đề gốc sau đó không làm đổi đề của ca này. Giờ bắt đầu tính từ bây giờ ({chon.phut} phút).</p>
        </HopXacNhan>
      )}
    </div>
  );
}
