// Trang Lớp và học sinh: tạo lớp bằng cách dán danh sách (Mã HS ⇥ Họ tên), app sinh mã cá nhân 4 số.
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../dung-chung/supabase';
import { cauLoi, LoiApp } from '../../../dung-chung/loi';
import { HopXacNhan, TrangThaiTai, baoNhanh } from '../../../dung-chung/giao-dien';
import { docDanhSach, sinhMaCaNhan, type KetQuaDoc } from '../../../modules/lop-hoc';

interface Lop {
  id: string;
  ten: string;
  nam_hoc: string;
  students: { count: number }[];
}
interface HocSinh {
  ma_hs: string;
  ho_ten: string;
  ma_ca_nhan: string;
}

const LOP_GIA = ['STT\tMã HS\tHọ và tên', '1\tHSGIA001\tNguyễn Văn An', '2\tHSGIA002\tTrần Thị Bình', '3\tHSGIA003\tLò Văn Chung', '4\tHSGIA004\tGiàng Thị Dung', '5\tHSGIA005\tMa Văn Em'].join('\n');

export async function dsLop(): Promise<Lop[]> {
  const { data, error } = await supabase.from('classes').select('id, ten, nam_hoc, students(count)').order('tao_luc', { ascending: false });
  if (error) throw new LoiApp('LOI_MAY_CHU');
  return data as Lop[];
}

async function taoLop(gvId: string, ten: string, namHoc: string, doc: KetQuaDoc) {
  const { data: lop, error } = await supabase.from('classes').insert({ teacher_id: gvId, ten, nam_hoc: namHoc }).select('id').single();
  if (error) throw new LoiApp('DU_LIEU_SAI');
  const ma = sinhMaCaNhan(doc.hocSinh.length);
  const { error: loi } = await supabase
    .from('students')
    .insert(doc.hocSinh.map((h, i) => ({ ...h, class_id: lop.id, teacher_id: gvId, ma_ca_nhan: ma[i] })));
  if (loi) {
    // Không để lớp lưu nửa vời.
    await supabase.from('classes').delete().eq('id', lop.id);
    throw new LoiApp('DU_LIEU_SAI');
  }
}

export function TrangLop({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<Lop[]>();
  const [loi, setLoi] = useState('');
  const [ten, setTen] = useState('8A');
  const [namHoc, setNamHoc] = useState('2026-2027');
  const [chu, setChu] = useState('');
  const [xacNhan, setXacNhan] = useState<KetQuaDoc>();
  const [dangLuu, setDangLuu] = useState(false);
  const [xem, setXem] = useState<{ lop: Lop; hs?: HocSinh[] }>();

  const tai = useCallback(() => dsLop().then(setDs, (e) => setLoi(cauLoi(e))), []);
  useEffect(() => {
    tai();
  }, [tai]);

  const doc = docDanhSach(chu);
  const moXem = async (lop: Lop) => {
    setXem({ lop });
    const { data } = await supabase.from('students').select('ma_hs, ho_ten, ma_ca_nhan').eq('class_id', lop.id).order('ho_ten');
    setXem({ lop, hs: (data ?? []) as HocSinh[] });
  };

  return (
    <div className="split">
      <div className="card">
        <h1>Lớp và học sinh</h1>
        <p className="sub">Chỉ lưu Mã HS, Họ tên, Lớp và mã cá nhân 4 số. Dùng tên giả khi thử.</p>
        <div className="grid g2" style={{ marginTop: 14 }}>
          <label className="f">
            Tên lớp
            <input value={ten} onChange={(e) => setTen(e.target.value)} maxLength={50} />
          </label>
          <label className="f">
            Năm học
            <input value={namHoc} onChange={(e) => setNamHoc(e.target.value)} placeholder="2026-2027" />
          </label>
        </div>
        <label className="f" style={{ marginTop: 12 }}>
          Danh sách (dán từ Excel: Mã HS, Họ tên)
          <textarea className="inp" value={chu} onChange={(e) => setChu(e.target.value)} placeholder="HS001	Nguyễn Văn An" />
        </label>
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="btn" onClick={() => setChu(LOP_GIA)}>
            Điền lớp giả 5 em
          </button>
          <button
            type="button"
            className="btn p"
            disabled={!doc.hocSinh.length || doc.loi.length > 0 || !/^\d{4}-\d{4}$/.test(namHoc) || !ten.trim()}
            onClick={() => setXacNhan(doc)}
          >
            Lưu lớp ({doc.hocSinh.length} em)
          </button>
        </div>
        {doc.loi.map((l) => (
          <p key={l.dong} className="err">
            Dòng {l.dong}: {l.lyDo}
          </p>
        ))}
      </div>
      <div className="card">
        <h3>Lớp của tôi</h3>
        <TrangThaiTai dangTai={!ds && !loi} loi={loi} trong={ds?.length === 0 && 'Chưa có lớp nào.'}>
          <div className="list">
            {ds?.map((l) => (
              <button type="button" key={l.id} className="item" onClick={() => moXem(l)}>
                <span className="tag">{l.students[0]?.count ?? 0}</span>
                <div>
                  <b>{l.ten}</b>
                  <span className="sub">Năm học {l.nam_hoc}</span>
                </div>
                <span className="sub">Xem mã</span>
              </button>
            ))}
          </div>
        </TrangThaiTai>
        {xem && (
          <div className="scroll" style={{ marginTop: 12 }}>
            <h3>Lớp {xem.lop.ten}: mã cá nhân để phát cho học sinh</h3>
            <TrangThaiTai dangTai={!xem.hs}>
              <table>
                <thead>
                  <tr>
                    <th>Mã HS</th>
                    <th>Họ và tên</th>
                    <th className="r">Mã cá nhân</th>
                  </tr>
                </thead>
                <tbody>
                  {xem.hs?.map((h) => (
                    <tr key={h.ma_hs}>
                      <td>{h.ma_hs}</td>
                      <td>{h.ho_ten}</td>
                      <td className="r">{h.ma_ca_nhan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TrangThaiTai>
          </div>
        )}
      </div>
      {xacNhan && (
        <HopXacNhan
          tieuDe={`Lưu lớp ${ten} với ${xacNhan.hocSinh.length} học sinh?`}
          nutDongY="Lưu lớp"
          dangLam={dangLuu}
          onHuy={() => setXacNhan(undefined)}
          onDongY={async () => {
            setDangLuu(true);
            try {
              await taoLop(gvId, ten.trim(), namHoc, xacNhan);
              baoNhanh('Đã lưu lớp');
              setChu('');
              tai();
            } catch (e) {
              baoNhanh(cauLoi(e));
            }
            setDangLuu(false);
            setXacNhan(undefined);
          }}
        >
          <p>App sẽ sinh mã cá nhân 4 số cho từng em. Xem và phát mã ở danh sách lớp.</p>
        </HopXacNhan>
      )}
    </div>
  );
}
