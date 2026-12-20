// Màn làm bài: đề giữ trên máy (IndexedDB, nhận lúc vào phòng), xáo theo hạt giống, lưu IndexedDB mỗi thay đổi, gửi máy chủ ~20 giây/lần,
import { ChuCongThuc } from '../../../core/utils/ChuCongThuc';
// đồng hồ theo giờ máy chủ, ghi rời màn hình, nộp (tự nộp khi hết giờ). ARCHITECTURE 7.3–7.4, 8b.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DeHocSinh, CauHocSinh } from '../../../core/types/deThi';
import type { NguLieu } from '../../../stimuli';
import { HienThiDoan, HienThiNghe } from '../../../stimuli';
import { layDangCauClient } from '../../../question-types/registry.client';
import { xaoTheoHat } from '../../../question-types/_contract/xao';
import { LoiApp, cauLoi } from '../../../core/utils/loi';
import { BieuTuong } from '../BieuTuong';
import { PhanNgoaiMay, type CauNgoaiMay } from '../NgoaiMay';
import { HopXacNhan, baoNhanh } from '../giao-dien';
import { useChongGianLan } from '../../../features/bao-mat';
import {
  docDeTrenMay, guiLuu, guiNop, luuBaiTrenMay, docBaiTrenMay, ghiTraLoi, ghiSuViec, taoGoi, daXacNhan, hopNhat, soThayDoiCho,
  khoangCho, treTuNopMs, trangThaiMang, doLech, baoRoiManHinh, manDau, type BaiTrenMay, type PhienThi, type BienNhan, type TrangThaiMang,
} from '../../../features/lam-bai';

interface CauHienThi {
  cau: CauHocSinh;
  pub: unknown;
  nguLieu: NguLieu | null;
  nhom: number;
}

/** Thứ tự câu trong nhóm và phương án trong câu xáo theo hạt giống riêng của học sinh. */
function xepDe(de: DeHocSinh, hat: number): CauHienThi[] {
  return de.nhom.flatMap((n, i) =>
    xaoTheoHat(n.cau.filter((c) => !layDangCauClient(c.type)?.ngoaiMay), hat + i).map((cau) => {
      const dang = layDangCauClient(cau.type);
      const hatCau = [...cau.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, hat);
      return { cau, pub: dang ? dang.shuffle(cau.pub, hatCau) : cau.pub, nguLieu: n.ngu_lieu, nhom: i };
    }),
  );
}

const LOI_PHIEN = ['VE_SAI', 'VE_HET_HAN', 'MAY_KHAC', 'GOI_SAI'];
const gio = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

type Man = 'tai' | 'san_sang' | 'lam' | 'dang_nop' | 'cho_gui' | 'loi_phien';

/** Câu tự luận / thực hành (làm ngoài phần mềm): giữ thứ tự đề, đánh số tiếp sau các câu làm trên máy. */
function cauNgoaiMay(de: DeHocSinh, soCauMay: number): CauNgoaiMay[] {
  return de.nhom.flatMap((n) => n.cau.filter((c) => layDangCauClient(c.type)?.ngoaiMay)).map((cau, i) => ({ stt: soCauMay + i + 1, cau }));
}

export function LamBai({ phien, onXong, onVaoLai }: { phien: PhienThi; onXong(b: BienNhan, ngoaiMay: CauNgoaiMay[]): void; onVaoLai(): void }) {
  const [de, setDe] = useState<DeHocSinh>();
  const [s, setS] = useState<BaiTrenMay>();
  const sRef = useRef<BaiTrenMay>(undefined);
  const [man, setMan] = useState<Man>('tai');
  const [loi, setLoi] = useState('');
  const [khoa, setKhoa] = useState(false);
  const [mang, setMang] = useState<TrangThaiMang>('tot');
  const [luuLuc, setLuuLuc] = useState('');
  const [hanNop, setHanNop] = useState(phien.hanNop);
  const [lech, setLech] = useState(phien.lech);
  const [bayGio, setBayGio] = useState(() => Date.now());
  const [chiSo, setChiSo] = useState(0);
  const [hoiNop, setHoiNop] = useState(false);
  const dangNop = useRef(false);
  const [duocMo, setDuocMo] = useState(false);
  const [choThe, setChoThe] = useState(false);
  const [roi, setRoi] = useState<{ tieuDe: string; chu: string } | null>(null);
  const [toanMan, setToanMan] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const doi = () => setToanMan(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', doi);
    return () => document.removeEventListener('fullscreenchange', doi);
  }, []);

  const capNhat = useCallback((fn: (x: BaiTrenMay) => BaiTrenMay) => {
    if (!sRef.current) return;
    sRef.current = fn(sRef.current);
    setS(sRef.current);
    luuBaiTrenMay(sRef.current).catch(() => baoNhanh('Máy không lưu được bài. Báo thầy cô.'));
  }, []);

  // Một bài chỉ làm ở một thẻ: hai thẻ cùng gửi sẽ trùng rev, máy chủ bỏ gói của thẻ sau mà thẻ đó tưởng đã lưu.
  // Thẻ thứ hai chờ đến khi thẻ kia đóng thì tự làm tiếp.
  useEffect(() => {
    if (!('locks' in navigator)) return setDuocMo(true);
    let tha = () => {};
    const giu = new Promise<void>((r) => (tha = r));
    const dung = new AbortController();
    const bao = setTimeout(() => setChoThe(true), 1500);
    navigator.locks
      .request('tm-bai:' + phien.baiId, { signal: dung.signal }, () => {
        clearTimeout(bao);
        setChoThe(false);
        setDuocMo(true);
        return giu;
      })
      .catch(() => {});
    return () => {
      clearTimeout(bao);
      dung.abort();
      tha();
    };
  }, [phien.baiId]);

  // Tải đề + bài trên máy (vào lại sau F5 vẫn còn).
  useEffect(() => {
    if (!duocMo) return;
    let huy = false;
    (async () => {
      try {
        const [d, trenMay] = await Promise.all([docDeTrenMay(phien.maBam), docBaiTrenMay(phien.baiId)]);
        if (huy) return;
        const bai = hopNhat(trenMay, phien.baiId, {}, 0);
        sRef.current = bai;
        setS(bai);
        setDe(d);
        setMan(manDau(bai));
      } catch (e) {
        // Không đọc được đề trên máy (bị xoá dữ liệu trình duyệt): vào lại để máy chủ gửi lại đề.
        setLoi(cauLoi(e));
        setMan('loi_phien');
      }
    })();
    return () => {
      huy = true;
    };
  }, [phien, duocMo]);

  const cauList = useMemo(() => (de ? xepDe(de, phien.hatGiong) : []), [de, phien.hatGiong]);
  const ngoaiMay = useMemo(() => (de ? cauNgoaiMay(de, cauList.length) : []), [de, cauList.length]);

  const nop = useCallback(async () => {
    if (dangNop.current || !sRef.current) return;
    dangNop.current = true;
    capNhat((x) => ({ ...x, daNop: true }));
    setMan('dang_nop');
    for (let lan = 0; ; lan++) {
      try {
        onXong(await guiNop(phien.ve, taoGoi(sRef.current!)), ngoaiMay);
        return;
      } catch (e) {
        if (e instanceof LoiApp && [...LOI_PHIEN, 'QUA_HAN', 'CA_DONG'].includes(e.ma)) {
          setLoi(cauLoi(e));
          setMan('loi_phien');
          return;
        }
        setMan('cho_gui');
        await new Promise((r) => setTimeout(r, khoangCho(lan + 1) * 1000));
      }
    }
  }, [capNhat, onXong, phien.ve, ngoaiMay]);

  // Vào lại khi đã bấm nộp trên máy mà chưa gửi được: gửi tiếp.
  useEffect(() => {
    if (man === 'dang_nop' && !dangNop.current) nop();
  }, [man, nop]);

  // Vòng gửi lưu bài: nhịp theo máy chủ, lỗi thì chờ tăng dần. Học sinh không bao giờ bị chặn màn hình vì mạng.
  useEffect(() => {
    if (man !== 'lam') return;
    let huy = false;
    let hen: ReturnType<typeof setTimeout>;
    let soLoi = 0;
    const chay = async () => {
      if (huy || !sRef.current || sRef.current.daNop) return;
      const goi = taoGoi(sRef.current);
      let cho: number;
      try {
        const kq = await guiLuu(phien.ve, goi);
        soLoi = 0;
        capNhat((x) => daXacNhan(x, goi.rev, kq.revMayChu));
        setHanNop(kq.hanNop);
        setLech(doLech(kq.gioMayChu));
        setLuuLuc(new Date().toLocaleTimeString('vi-VN'));
        setKhoa(kq.trangThai === 'khoa');
        cho = khoangCho(0, kq.choGiay);
      } catch (e) {
        if (e instanceof LoiApp && (e.ma === 'CA_DONG' || e.ma === 'QUA_HAN')) return void nop();
        if (e instanceof LoiApp && LOI_PHIEN.includes(e.ma)) {
          setLoi(cauLoi(e));
          return setMan('loi_phien');
        }
        soLoi++;
        cho = khoangCho(soLoi);
      }
      setMang(trangThaiMang(soLoi, navigator.onLine));
      if (!huy) hen = setTimeout(chay, cho * 1000);
    };
    hen = setTimeout(chay, 1000);
    const matMang = () => {
      capNhat((x) => ghiSuViec(x, 'mat_mang'));
      setMang('mat');
    };
    const coMang = () => {
      capNhat((x) => ghiSuViec(x, 'co_mang'));
      clearTimeout(hen);
      hen = setTimeout(chay, 500);
    };
    addEventListener('offline', matMang);
    addEventListener('online', coMang);
    return () => {
      huy = true;
      clearTimeout(hen);
      removeEventListener('offline', matMang);
      removeEventListener('online', coMang);
    };
  }, [man, phien.ve, capNhat, nop]);

  // Đồng hồ theo giờ máy chủ; hết giờ thì tự nộp sau một khoảng trễ ngẫu nhiên.
  useEffect(() => {
    const t = setInterval(() => setBayGio(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const conLai = hanNop - (bayGio + lech);
  useEffect(() => {
    if (man !== 'lam' || conLai > 0) return;
    const t = setTimeout(nop, treTuNopMs());
    return () => clearTimeout(t);
  }, [man, conLai <= 0, nop]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mở khoá thì máy chủ đếm lại số lần rời từ 0: máy học sinh cũng đếm lại cho khớp.
  const khoaTruoc = useRef(false);
  useEffect(() => {
    if (khoaTruoc.current && !khoa) capNhat((x) => ({ ...x, soLanRoi: 0 }));
    khoaTruoc.current = khoa;
  }, [khoa, capNhat]);

  useChongGianLan(man === 'lam', () => {
    capNhat((x) => ghiSuViec(x, 'roi_man_hinh'));
    const bao = baoRoiManHinh(sRef.current?.soLanRoi ?? 0, phien.caiDat.khoaSau ?? 0);
    setRoi(bao);
    baoNhanh(`${bao.tieuDe}. ${bao.chu}`, 10000);
  });

  if (choThe)
    return (
      <div className="card narrow">
        <h1>Bài đang mở ở thẻ khác</h1>
        <p className="sub">Đóng thẻ kia thì thẻ này tự làm tiếp. Bài đã làm vẫn lưu trên máy.</p>
      </div>
    );
  if (loi && man !== 'loi_phien') return <div className="card narrow"><p className="err">{loi}</p></div>;

  if (man === 'loi_phien')
    return (
      <div className="card narrow">
        <h1>Cần vào lại phòng thi</h1>
        <p>{loi}</p>
        <p className="sub">Bài em đã làm vẫn lưu trên máy này.</p>
        <button type="button" className="btn p" onClick={onVaoLai}>Vào lại</button>
      </div>
    );

  if (!de || !s || man === 'tai') return <div className="card narrow"><p className="sub">Đang tải đề…</p></div>;

  if (man === 'dang_nop' || man === 'cho_gui')
    return (
      <div className="card narrow lockbox">
        <h1>{man === 'cho_gui' ? 'Bài đã nộp trên máy, đang chờ mạng để gửi' : 'Đang gửi bài…'}</h1>
        <p>Đừng tắt máy. Có mạng lại máy tự gửi và hiện biên nhận.</p>
      </div>
    );

  if (man === 'san_sang')
    return (
      <div className="card narrow">
        <h1>Chào {phien.hoTen}</h1>
        <p>Đề có {cauList.length} câu làm trên máy. Bài được lưu trên máy liên tục; rớt mạng em cứ làm tiếp.</p>
        {ngoaiMay.length > 0 && (
          <p className="nm-bao" style={{ margin: '8px 0' }}>
            <b>Có thêm {ngoaiMay.length} câu tự luận / thực hành</b>
            <span>Các câu này không làm trên phần mềm thi (làm trên giấy kiểm tra hoặc trên máy tính). Xem ở cuối bài.</span>
          </p>
        )}
        <p className="sub">Không đổi tab, không thoát toàn màn hình: thầy cô thấy số lần em rời màn hình{phien.caiDat.khoaSau ? `, rời ${phien.caiDat.khoaSau} lần thì bài bị khoá` : ''}.</p>
        <button type="button" className="btn p" style={{ width: '100%', marginTop: 12 }} onClick={() => {
          document.documentElement.requestFullscreen?.().catch(() => undefined);
          capNhat((x) => ({ ...x, daBatDau: true }));
          setMan('lam');
        }}>
          Bắt đầu làm bài
        </button>
      </div>
    );

  // chiSo = cauList.length: trang các câu tự luận / thực hành ở cuối bài.
  const trangNgoaiMay = chiSo >= cauList.length && ngoaiMay.length > 0;
  const ht = cauList[Math.min(chiSo, cauList.length - 1)];
  const dang = layDangCauClient(ht.cau.type);
  const tl = (id: string) => s.bai[id]?.a;
  const xong = (c: CauHienThi) => !!layDangCauClient(c.cau.type)?.isAnswered(tl(c.cau.id));
  const doDang = (c: CauHienThi) => !!layDangCauClient(c.cau.type)?.isPartial(tl(c.cau.id));
  const soXong = cauList.filter(xong).length;
  const cho = soThayDoiCho(s);

  return (
    <>
      {roi && (
        <div className="modal on roi-mh" role="alertdialog" aria-modal="true" aria-label={roi.tieuDe}>
          <div className="card">
            <h2>{roi.tieuDe}</h2>
            <p>{roi.chu}</p>
            <p className="sub">Không đổi tab, không thoát toàn màn hình khi đang làm bài.</p>
            <button type="button" className="btn p" autoFocus onClick={() => {
              document.documentElement.requestFullscreen?.().catch(() => undefined);
              setRoi(null);
            }}>
              Quay lại làm bài
            </button>
          </div>
        </div>
      )}
      {/* Tải lại trang (F5) hay vào lại thì mất toàn màn hình; trình duyệt chỉ cho bật lại khi em bấm. */}
      {!roi && !toanMan && document.fullscreenEnabled && (
        <div className="modal on roi-mh vao-tm" role="dialog" aria-modal="true" aria-label="Vào toàn màn hình">
          <div className="card">
            <h2>Làm bài ở chế độ toàn màn hình</h2>
            <p>Bấm nút dưới để làm tiếp. Bài đã làm vẫn giữ nguyên.</p>
            <button type="button" className="btn p" autoFocus onClick={() => document.documentElement.requestFullscreen().catch(() => undefined)}>
              Vào toàn màn hình
            </button>
          </div>
        </div>
      )}
      <div className="ebar">
        <div className={'timer' + (conLai < 5 * 60000 ? ' low' : '')}><BieuTuong ten="clock" />{gio(conLai)}</div>
        <span className={'pill' + (mang === 'mat' ? ' off' : mang === 'cham' ? ' slow' : '')}>
          {mang === 'mat' ? <><BieuTuong ten="off" />Mất mạng · {cho} thay đổi lưu trên máy, cứ làm tiếp</>
            : mang === 'cham' && cho ? <><BieuTuong ten="sync" />Mạng chậm · đang gửi lại {cho} thay đổi</>
            : <><BieuTuong ten="check" />{luuLuc ? 'Đã lưu lên máy chủ ' + luuLuc : 'Sẵn sàng'}</>}
        </span>
        <div className="prog"><small>{phien.hoTen} · đã làm {soXong}/{cauList.length}</small><div className="bar"><i style={{ width: `${(soXong / cauList.length) * 100}%` }} /></div></div>
        <button type="button" className="btn p" onClick={() => setHoiNop(true)}>Nộp bài</button>
      </div>
      <div className="exam">
        <div className="card">
          {trangNgoaiMay ? (
            <>
              <PhanNgoaiMay ds={ngoaiMay} />
              <div className="row" style={{ marginTop: 16, justifyContent: 'space-between' }}>
                <button type="button" className="btn" onClick={() => setChiSo(cauList.length - 1)}>Câu trước</button>
                <button type="button" className="btn p" onClick={() => setHoiNop(true)}>Nộp bài trên máy</button>
              </div>
            </>
          ) : (<>
          {khoa && (
            <div className="offnote"><BieuTuong ten="lock" />Bài đang tạm khoá vì rời màn hình nhiều lần. Gọi thầy cô mở khoá; bài vẫn giữ nguyên.</div>
          )}
          {ht.nguLieu?.loai === 'passage' && <HienThiDoan nl={ht.nguLieu} />}
          {ht.nguLieu?.loai === 'audio' && (
            <HienThiNghe nl={ht.nguLieu} daNghe={s.luotNghe['n' + ht.nhom] ?? 0} toiDa={phien.caiDat.soLanNghe ?? 2}
              onNghe={() => capNhat((x) => ({ ...x, luotNghe: { ...x.luotNghe, ['n' + ht.nhom]: (x.luotNghe['n' + ht.nhom] ?? 0) + 1 } }))} />
          )}
          <div className="qhd">
            <b>Câu {chiSo + 1}/{cauList.length}</b>
            <button type="button" className={'btn sm flag' + (s.danhDau.includes(ht.cau.id) ? ' on' : '')} onClick={() =>
              capNhat((x) => ({ ...x, danhDau: x.danhDau.includes(ht.cau.id) ? x.danhDau.filter((d) => d !== ht.cau.id) : [...x.danhDau, ht.cau.id] }))}>
              <BieuTuong ten="flag" />Xem lại sau
            </button>
          </div>
          <p className="q"><ChuCongThuc chu={(ht.pub as { de?: string }).de ?? ''} /></p>
          {dang ? (
            <dang.HienThi key={ht.cau.id} pub={ht.pub} ans={tl(ht.cau.id)} khoa={khoa}
              onChange={(a: unknown) => capNhat((x) => ghiTraLoi(x, ht.cau.id, { type: ht.cau.type, v: ht.cau.v, a }))} />
          ) : (
            <p className="err">Dạng câu này chưa hỗ trợ trên máy em. Báo thầy cô.</p>
          )}
          <div className="row" style={{ marginTop: 16, justifyContent: 'space-between' }}>
            <button type="button" className="btn" disabled={chiSo === 0} onClick={() => setChiSo(chiSo - 1)}>Câu trước</button>
            <button type="button" className="btn" disabled={chiSo === cauList.length - 1 && !ngoaiMay.length} onClick={() => setChiSo(chiSo + 1)}>
              {chiSo === cauList.length - 1 && ngoaiMay.length ? 'Phần tự luận / thực hành' : 'Câu sau'}
            </button>
          </div>
          </>)}
        </div>
        <div className="card">
          <h3>Danh sách câu</h3>
          <div className="qnav">
            {cauList.map((c, i) => (
              <button type="button" key={c.cau.id} onClick={() => setChiSo(i)}
                className={[xong(c) ? 'a' : doDang(c) ? 'pt' : '', s.danhDau.includes(c.cau.id) ? 'fl' : '', i === chiSo ? 'c' : ''].join(' ')}>
                {i + 1}
              </button>
            ))}
            {ngoaiMay.length > 0 && (
              <button type="button" className={'nm' + (trangNgoaiMay ? ' c' : '')} onClick={() => setChiSo(cauList.length)}>
                Câu {ngoaiMay[0].stt}{ngoaiMay.length > 1 ? `–${ngoaiMay.at(-1)!.stt}` : ''}: tự luận / thực hành
              </button>
            )}
          </div>
        </div>
      </div>
      {hoiNop && (() => {
        const chuaLam = cauList.map((c, i) => (!xong(c) && !doDang(c) ? i + 1 : 0)).filter(Boolean);
        const lamDo = cauList.map((c, i) => (doDang(c) ? i + 1 : 0)).filter(Boolean);
        return (
          <HopXacNhan tieuDe="Nộp bài?" nutDongY="Nộp bài" onHuy={() => setHoiNop(false)} onDongY={() => {
            setHoiNop(false);
            nop();
          }}>
            {chuaLam.length > 0 && <p className="err">Còn {chuaLam.length} câu chưa làm: {chuaLam.join(', ')}.</p>}
            {lamDo.length > 0 && <p className="err">Câu đúng/sai mới làm dở: {lamDo.join(', ')}.</p>}
            {s.danhDau.length > 0 && <p>Em đánh dấu xem lại {s.danhDau.length} câu.</p>}
            {ngoaiMay.length > 0 && <p><b>Phần tự luận / thực hành ({ngoaiMay.length} câu) không nộp ở đây.</b> Nộp xong, màn hình sẽ hiện lại các câu đó để em làm tiếp.</p>}
            <p>Nộp rồi thì không sửa được nữa.</p>
          </HopXacNhan>
        );
      })()}
    </>
  );
}
