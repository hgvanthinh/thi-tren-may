// Trang Kết quả: gọi máy chấm cho ca rồi hiện điểm thang 10 + điểm thô; chấp nhận thêm cách viết cho câu trả lời ngắn.
import { useCallback, useEffect, useState } from 'react';
import { supabase, goiHamEdge, goiRpc } from '../../../dung-chung/supabase';
import { cauLoi } from '../../../dung-chung/loi';
import { quyThang10 } from '../../../dung-chung/diem';
import { HopXacNhan, baoNhanh } from '../../../dung-chung/giao-dien';
import type { DongTomTat } from '../../../modules/theo-doi';

interface BaiChiTiet {
  bai_lam: Record<string, { type: string; a: { viet?: string } }>;
  chi_tiet: Record<string, { tiLe: number }> | null;
}

/** Câu trả lời ngắn bị chấm 0, gom theo cách viết, để giáo viên xem có nên chấp nhận không. */
async function cauVietKhac(caId: string) {
  const { data } = await supabase.from('attempts').select('bai_lam, chi_tiet').eq('session_id', caId).eq('trang_thai', 'da_nop');
  const dem = new Map<string, { cau: string; viet: string; so: number }>();
  for (const b of (data ?? []) as BaiChiTiet[]) {
    for (const [cau, tl] of Object.entries(b.bai_lam)) {
      const viet = tl.a?.viet?.trim().toLowerCase();
      if (tl.type !== 'tra-loi-ngan' || !viet || !b.chi_tiet || b.chi_tiet[cau]?.tiLe !== 0) continue;
      const k = cau + '|' + viet;
      dem.set(k, { cau, viet, so: (dem.get(k)?.so ?? 0) + 1 });
    }
  }
  return [...dem.values()].sort((a, b) => b.so - a.so).slice(0, 30);
}

export function TrangKetQua({ caId }: { caId?: string }) {
  const [ds, setDs] = useState<DongTomTat[]>();
  const [ten, setTen] = useState('');
  const [loi, setLoi] = useState('');
  const [dangCham, setDangCham] = useState(false);
  const [viet, setViet] = useState<{ cau: string; viet: string; so: number }[]>([]);
  const [chapNhan, setChapNhan] = useState<{ cau: string; viet: string }>();

  const tai = useCallback(async () => {
    if (!caId) return;
    setDangCham(true);
    try {
      await goiHamEdge('may-cham', { ca: caId });
      const tt = await goiRpc<{ ten: string; hoc_sinh: DongTomTat[] }>('tom_tat_ca', { p_ca: caId });
      setTen(tt.ten);
      setDs(tt.hoc_sinh);
      setViet(await cauVietKhac(caId));
      setLoi('');
    } catch (e) {
      setLoi(cauLoi(e));
    }
    setDangCham(false);
  }, [caId]);
  useEffect(() => {
    tai();
  }, [tai]);

  if (!caId) return <div className="card"><h1>Kết quả và điểm</h1><p className="sub">Chọn một ca ở trang "Mở ca thi".</p></div>;
  const daNop = ds?.filter((d) => d.trang_thai === 'da_nop') ?? [];

  return (
    <div className="split">
      <div className="card">
        <div className="head">
          <div>
            <h1>Kết quả</h1>
            <p className="sub">{ten} · {daNop.length} bài đã nộp{loi && <span className="err"> · {loi}</span>}</p>
          </div>
          <button type="button" className="btn" onClick={tai} disabled={dangCham}>{dangCham ? 'Đang chấm…' : 'Chấm và tải lại'}</button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr><th className="r">STT</th><th>Họ và tên</th><th>Trạng thái</th><th className="r">Điểm (thang 10)</th><th className="r">Điểm thô</th></tr>
            </thead>
            <tbody>
              {ds?.map((d, i) => (
                <tr key={d.hoc_sinh_id}>
                  <td className="r">{i + 1}</td>
                  <td>{d.ho_ten}</td>
                  <td>{d.trang_thai === 'da_nop' ? (d.da_cham ? 'Đã chấm' : 'Đang chấm…') : d.trang_thai === 'chua_vao' ? 'Không thi' : 'Chưa nộp'}</td>
                  <td className="r"><b>{d.da_cham && d.diem_toi_da ? quyThang10(Number(d.diem), Number(d.diem_toi_da)).toLocaleString('vi-VN') : ''}</b></td>
                  <td className="r">{d.da_cham ? `${Number(d.diem).toLocaleString('vi-VN')}/${Number(d.diem_toi_da).toLocaleString('vi-VN')}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <h3>Trả lời ngắn bị chấm sai</h3>
        <p className="sub">Nếu cách viết của học sinh cũng đúng, bấm "Chấp nhận": cả ca được chấm lại.</p>
        {viet.length === 0 && <p className="sub">Không có.</p>}
        {viet.map((v) => (
          <div key={v.cau + v.viet} className="pend-row">
            <span>Câu {v.cau}: "<b>{v.viet}</b>" ({v.so} em)</span>
            <button type="button" className="btn sm" onClick={() => setChapNhan(v)}>Chấp nhận</button>
          </div>
        ))}
      </div>
      {chapNhan && (
        <HopXacNhan
          tieuDe={`Chấp nhận "${chapNhan.viet}" cho câu ${chapNhan.cau}?`}
          nutDongY="Chấp nhận và chấm lại"
          onHuy={() => setChapNhan(undefined)}
          onDongY={async () => {
            try {
              await goiRpc('them_dap_an', { p_ca: caId, p_cau: chapNhan.cau, p_dap_an: chapNhan.viet });
              baoNhanh('Đã chấp nhận, đang chấm lại');
            } catch (e) {
              baoNhanh(cauLoi(e));
            }
            setChapNhan(undefined);
            tai();
          }}
        >
          <p>Mọi bài của ca có cách viết này sẽ được tính đúng.</p>
        </HopXacNhan>
      )}
    </div>
  );
}
