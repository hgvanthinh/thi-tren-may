// Trang học sinh (hs/index.html, địa chỉ /hs/): vào phòng → làm bài → biên nhận. Vào lại sau F5 nhờ phiên giữ trong IndexedDB.
import { useEffect, useState } from 'react';
import { ThanhTren } from './BieuTuong';
import { Toast } from './giao-dien';
import { daCauHinhMayChu } from '../../core/services/goiHamHocSinh';
import {
  docPhien, luuPhien, xoaPhien, docBaiTrenMay, luuBaiTrenMay, luuDeTrenMay, hopNhat, doLech,
  type PhienThi, type KetQuaVao, type BienNhan,
} from '../../features/lam-bai';
import { VaoThi } from './vao-thi';
import { LamBai } from './lam-bai';
import { BienNhanBai } from './bien-nhan';
import type { CauNgoaiMay } from './NgoaiMay';

type Man = { m: 'tai' } | { m: 'vao' } | { m: 'lam'; phien: PhienThi } | { m: 'xong'; bn: BienNhan; hoTen?: string; ngoaiMay?: CauNgoaiMay[] };

export function HocSinhApp() {
  const [man, setMan] = useState<Man>({ m: 'tai' });

  useEffect(() => {
    docPhien().then((p) => setMan(p ? { m: 'lam', phien: p } : { m: 'vao' }), () => setMan({ m: 'vao' }));
  }, []);

  const vao = async (kq: KetQuaVao) => {
    const phien: PhienThi = {
      ve: kq.ve, baiId: kq.baiId, maPhong: kq.maPhong, hoTen: kq.hoTen, hanNop: kq.hanNop,
      lech: doLech(kq.gioMayChu), hatGiong: kq.hatGiong, maBam: kq.maBam, caiDat: kq.caiDat,
    };
    // Máy chủ chỉ gửi đề khi máy chưa có đúng bản này (so mã băm).
    if (kq.de) await luuDeTrenMay(kq.maBam, kq.de);
    // Gộp bài trên máy (nếu có) với bài máy chủ đang giữ (đổi máy sau khi mở khoá).
    await luuBaiTrenMay(hopNhat(await docBaiTrenMay(phien.baiId), phien.baiId, kq.baiLam ?? {}, kq.rev ?? 0));
    await luuPhien(phien);
    setMan({ m: 'lam', phien });
  };

  const xong = async (bn: BienNhan, hoTen?: string, ngoaiMay?: CauNgoaiMay[]) => {
    await xoaPhien();
    setMan({ m: 'xong', bn, hoTen, ngoaiMay });
  };

  // Ngoài giờ làm bài: nền tím như trang chủ GVĐM. Đang làm bài: nền nhạt cho dễ đọc, không có đường ra trang khác.
  const dangLam = man.m === 'lam';
  return (
    <div className={'mode-hs' + (dangLam ? '' : ' nen')}>
      <ThanhTren phu="Kiểm tra định kì trong phòng máy">
        {!dangLam && <a className="navbtn" href="/">Trang giáo viên</a>}
      </ThanhTren>
      <main className="stu">
        {!daCauHinhMayChu && <p className="err">Trang thi chưa nối máy chủ.</p>}
        {man.m === 'tai' && <p className="sub">Đang mở…</p>}
        {man.m === 'vao' && <VaoThi onVao={vao} onDaNop={(bienNhan) => xong({ bienNhan, soCauDaLam: -1, nopLuc: 0 })} />}
        {man.m === 'lam' && (
          <LamBai phien={man.phien} onXong={(bn, ngoaiMay) => xong(bn, man.phien.hoTen, ngoaiMay)} onVaoLai={async () => {
            await xoaPhien();
            setMan({ m: 'vao' });
          }} />
        )}
        {man.m === 'xong' && <BienNhanBai bn={man.bn} hoTen={man.hoTen} ngoaiMay={man.ngoaiMay} onMoi={() => setMan({ m: 'vao' })} />}
      </main>
      {!dangLam && <footer className="chan">Phòng Thi Đổi Mới · ứng dụng đi cùng Giáo viên Đổi mới</footer>}
      <Toast />
    </div>
  );
}
