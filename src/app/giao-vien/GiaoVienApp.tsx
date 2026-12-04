// Khung trang giáo viên: kiểm đăng nhập, thanh bên, điều hướng bằng #hash (không thêm thư viện router).
import { useEffect, useState } from 'react';
import { useGiaoVien, vaoDemo, dangXuat, choDemo } from '../../modules/dang-nhap';
import { daCauHinh } from '../../dung-chung/supabase';
import { cauLoi } from '../../dung-chung/loi';
import { BieuTuong, ThanhTren } from '../../dung-chung/BieuTuong';
import { Toast } from '../../dung-chung/giao-dien';
import { TrangDe } from './de';
import { TrangLop } from './lop';
import { TrangCaThi } from './ca-thi';
import { TrangTheoDoi } from './theo-doi';
import { TrangKetQua } from './ket-qua';

const MUC = [
  ['de', 'doc', 'Đề kiểm tra'],
  ['lop', 'users', 'Lớp và học sinh'],
  ['ca-thi', 'play', 'Mở ca thi'],
  ['theo-doi', 'mon', 'Theo dõi phòng thi'],
  ['ket-qua', 'chart', 'Kết quả và điểm'],
] as const;

function useHash(): [string, string | undefined] {
  const doc = () => location.hash.slice(1).split('/');
  const [h, setH] = useState(doc);
  useEffect(() => {
    const doi = () => setH(doc());
    addEventListener('hashchange', doi);
    return () => removeEventListener('hashchange', doi);
  }, []);
  return [h[0] || 'de', h[1]];
}

export function GiaoVienApp() {
  const gv = useGiaoVien();
  const [trang, thamSo] = useHash();

  if (!daCauHinh) return <ChuaCauHinh />;
  if (gv === undefined) return <p className="stu sub">Đang kiểm tra đăng nhập…</p>;
  if (!gv) return <DangNhap />;

  return (
    <>
      <ThanhTren phu="Giáo viên · kiểm tra định kì trên máy tính">
        <span className="sub">{gv.ten}</span>
        <button type="button" className="themebtn" onClick={() => dangXuat()}>
          Đăng xuất
        </button>
      </ThanhTren>
      {gv.laDemo && <div className="note">Tài khoản demo · chỉ dùng thử, dữ liệu là tên giả</div>}
      <main className="shell">
        <aside className="side">
          <h2>Kiểm tra định kì</h2>
          <nav aria-label="Mục của giáo viên">
            {MUC.map(([k, ic, ten]) => (
              <a key={k} href={'#' + k} className={k === trang ? 'on' : ''} aria-current={k === trang ? 'page' : undefined}>
                <BieuTuong ten={ic} />
                {ten}
              </a>
            ))}
          </nav>
        </aside>
        <section>
          {trang === 'de' && <TrangDe gvId={gv.id} />}
          {trang === 'lop' && <TrangLop gvId={gv.id} />}
          {trang === 'ca-thi' && <TrangCaThi />}
          {trang === 'theo-doi' && <TrangTheoDoi caId={thamSo} />}
          {trang === 'ket-qua' && <TrangKetQua caId={thamSo} />}
        </section>
      </main>
      <Toast />
    </>
  );
}

function DangNhap() {
  const [dangVao, setDangVao] = useState(false);
  const [loi, setLoi] = useState('');
  return (
    <>
      <ThanhTren phu="Kết nối Giáo viên Đổi mới" />
      <div className="card loginbox">
        <h1>Đăng nhập</h1>
        <p className="sub">Bản thử nghiệm. Đăng nhập Google (dùng chung tài khoản GVĐM) sẽ có ở bản sau.</p>
        {choDemo ? (
          <button
            type="button"
            className="btn p"
            style={{ width: '100%', marginTop: 16 }}
            disabled={dangVao}
            onClick={async () => {
              setDangVao(true);
              setLoi('');
              try {
                await vaoDemo();
              } catch (e) {
                setLoi(cauLoi(e));
                setDangVao(false);
              }
            }}
          >
            {dangVao ? 'Đang vào…' : 'Vào bằng tài khoản demo'}
          </button>
        ) : (
          <p className="err">Bản này chưa bật tài khoản demo.</p>
        )}
        {loi && <p className="err">{loi}</p>}
      </div>
    </>
  );
}

function ChuaCauHinh() {
  return (
    <div className="card loginbox">
      <h1>Chưa nối máy chủ</h1>
      <p>Tạo tệp <code>.env.local</code> theo <code>.env.example</code> (địa chỉ Supabase và khoá anon), rồi chạy lại.</p>
    </div>
  );
}
