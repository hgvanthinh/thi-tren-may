// Trang học sinh (thi.html): vào phòng → làm bài → biên nhận. Vào lại sau F5 nhờ phiên giữ trong IndexedDB.
import { useEffect, useState } from 'react';
import { ThanhTren } from '../../dung-chung/BieuTuong';
import { Toast } from '../../dung-chung/giao-dien';
import { daCauHinh } from '../../dung-chung/supabase';
import { docPhien, luuPhien, xoaPhien, docBaiTrenMay, luuBaiTrenMay, hopNhat, doLech, type PhienThi, type KetQuaVao, type BienNhan } from '../../modules/lam-bai';
import { VaoThi } from './vao-thi';
import { LamBai } from './lam-bai';
import { BienNhanBai } from './bien-nhan';

type Man = { m: 'tai' } | { m: 'vao' } | { m: 'lam'; phien: PhienThi } | { m: 'xong'; bn: BienNhan; hoTen?: string };

export function HocSinhApp() {
  const [man, setMan] = useState<Man>({ m: 'tai' });

  useEffect(() => {
    docPhien().then((p) => setMan(p ? { m: 'lam', phien: p } : { m: 'vao' }), () => setMan({ m: 'vao' }));
  }, []);

  const vao = async (kq: KetQuaVao) => {
    const phien: PhienThi = {
      ve: kq.ve, baiId: kq.ve.split('.')[0], maPhong: kq.ma_phong, hoTen: kq.ho_ten, hanNop: kq.han_nop,
      lech: doLech(kq.gio_may_chu), hatGiong: kq.hat_giong, deUrl: kq.de_url, caiDat: kq.cai_dat ?? {},
    };
    // Gộp bài trên máy (nếu có) với bài máy chủ đang giữ (đổi máy sau khi mở khoá).
    await luuBaiTrenMay(hopNhat(await docBaiTrenMay(phien.baiId), phien.baiId, kq.bai_lam ?? {}, kq.rev ?? 0));
    await luuPhien(phien);
    setMan({ m: 'lam', phien });
  };

  const xong = async (bn: BienNhan, hoTen?: string) => {
    await xoaPhien();
    setMan({ m: 'xong', bn, hoTen });
  };

  return (
    <div className="mode-hs">
      <ThanhTren phu="Học sinh · làm bài kiểm tra" />
      <main className="stu">
        {!daCauHinh && <p className="err">Trang thi chưa nối máy chủ.</p>}
        {man.m === 'tai' && <p className="sub">Đang mở…</p>}
        {man.m === 'vao' && <VaoThi onVao={vao} onDaNop={(bien_nhan) => xong({ bien_nhan, so_cau_da_lam: -1, nop_luc: '' })} />}
        {man.m === 'lam' && (
          <LamBai phien={man.phien} onXong={(bn) => xong(bn, man.phien.hoTen)} onVaoLai={async () => {
            await xoaPhien();
            setMan({ m: 'vao' });
          }} />
        )}
        {man.m === 'xong' && <BienNhanBai bn={man.bn} hoTen={man.hoTen} onMoi={() => setMan({ m: 'vao' })} />}
      </main>
      <Toast />
    </div>
  );
}
