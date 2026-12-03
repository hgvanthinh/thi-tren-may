// Trang Đề kiểm tra: danh sách đề của mình, tạo đề mẫu (dữ liệu giả), xem trước như học sinh thấy (không đáp án).
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../../dung-chung/supabase';
import { cauLoi, LoiApp } from '../../../dung-chung/loi';
import { DE_MAU } from '../../../dung-chung/de-mau';
import { TrangThaiTai, baoNhanh } from '../../../dung-chung/giao-dien';
import { layDangCauClient } from '../../../question-types/registry.client';

interface DeDong {
  id: string;
  ten: string;
  tao_luc: string;
  noi_dung: { nhom: { ngu_lieu: { loai: string; text?: string } | null; cau: { id: string; type: string; diem: number; de: string }[] }[] };
}

export async function dsDe(): Promise<DeDong[]> {
  const { data, error } = await supabase.from('exams').select('id, ten, tao_luc, noi_dung').order('tao_luc', { ascending: false });
  if (error) throw new LoiApp('LOI_MAY_CHU');
  return data as DeDong[];
}

export function TrangDe({ gvId }: { gvId: string }) {
  const [ds, setDs] = useState<DeDong[]>();
  const [loi, setLoi] = useState('');
  const [dangTao, setDangTao] = useState(false);
  const [xem, setXem] = useState<DeDong>();

  const tai = useCallback(() => dsDe().then(setDs, (e) => setLoi(cauLoi(e))), []);
  useEffect(() => {
    tai();
  }, [tai]);

  const taoMau = async () => {
    setDangTao(true);
    const { error } = await supabase.from('exams').insert({ teacher_id: gvId, ten: DE_MAU.ten, nguon: 'mau', noi_dung: DE_MAU.noi_dung });
    setDangTao(false);
    if (error) return baoNhanh(cauLoi(new LoiApp('LOI_MAY_CHU')));
    baoNhanh('Đã tạo đề mẫu');
    tai();
  };

  return (
    <div className="card">
      <div className="head">
        <div>
          <h1>Đề kiểm tra</h1>
          <p className="sub">Đề kéo từ GVĐM sẽ có ở bản sau. Bản này dùng đề mẫu (dữ liệu giả).</p>
        </div>
        <button type="button" className="btn p" onClick={taoMau} disabled={dangTao}>
          {dangTao ? 'Đang tạo…' : 'Tạo đề mẫu'}
        </button>
      </div>
      <TrangThaiTai dangTai={!ds && !loi} loi={loi} trong={ds?.length === 0 && 'Chưa có đề nào. Bấm "Tạo đề mẫu".'}>
        <div className="list">
          {ds?.map((d) => {
            const cau = d.noi_dung.nhom.flatMap((n) => n.cau);
            return (
              <button type="button" key={d.id} className="item" onClick={() => setXem(xem?.id === d.id ? undefined : d)}>
                <span className="tag">{cau.length}</span>
                <div>
                  <b>{d.ten}</b>
                  <div className="chips">
                    {[...new Set(cau.map((c) => c.type))].map((t) => (
                      <span key={t} className="chip gv">{t}</span>
                    ))}
                    <span className="chip">{cau.reduce((t, c) => t + c.diem, 0)} điểm</span>
                  </div>
                </div>
                <span className="sub">{new Date(d.tao_luc).toLocaleDateString('vi-VN')}</span>
              </button>
            );
          })}
        </div>
      </TrangThaiTai>
      {xem && <XemTruoc de={xem} />}
    </div>
  );
}

/** Xem trước như học sinh thấy: chỉ hiện đề, không hiện đáp án (đáp án chỉ tách ở máy chủ khi mở ca). */
function XemTruoc({ de }: { de: DeDong }) {
  let so = 0;
  return (
    <div className="card" style={{ marginTop: 16, boxShadow: 'none', border: '1px solid var(--line)' }}>
      <h3>Xem trước: {de.ten}</h3>
      {de.noi_dung.nhom.map((n, i) => (
        <div key={i}>
          {n.ngu_lieu?.text && <div className="passage">{n.ngu_lieu.text}</div>}
          {n.cau.map((c) => (
            <p key={c.id}>
              <b>Câu {++so}</b> ({c.diem} điểm, {layDangCauClient(c.type) ? c.type : 'dạng chưa hỗ trợ'}): {c.de}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
