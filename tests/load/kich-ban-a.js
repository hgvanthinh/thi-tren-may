// Thử tải kịch bản A (ARCHITECTURE mục 9): 500 học sinh vào trong 2 phút, lưu bài 20 giây/lần, nộp rải trong 1 phút.
// Chạy: xem tests/load/README.md. Chưa chạy ở vòng 001 (cần project thật + máy cloud).
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { SharedArray } from 'k6/data';

const BASE = __ENV.SUPABASE_URL;
const ANON = __ENV.SUPABASE_ANON_KEY;
const MA_PHONG = __ENV.MA_PHONG;
const MA_CA_NHAN = __ENV.MA_CA_NHAN || '2468';
const SO_HS = Number(__ENV.SO_HS || 500);
const PHUT_LAM = Number(__ENV.PHUT_LAM || 45);
const GIAY_VAO = Number(__ENV.GIAY_VAO || 120);
const GIAY_NOP = Number(__ENV.GIAY_NOP || 60);

const cauDaGui = new Counter('cau_da_gui');
const goiLuu = new Counter('goi_luu');

export const options = {
  scenarios: {
    kich_ban_a: { executor: 'per-vu-iterations', vus: SO_HS, iterations: 1, maxDuration: `${PHUT_LAM + 10}m` },
  },
  thresholds: {
    'http_req_duration{lenh:vao}': ['p(95)<1000'],
    'http_req_duration{lenh:luu}': ['p(95)<500'],
    'http_req_duration{lenh:nop}': ['p(95)<1000'],
    'http_req_failed{lenh:luu}': ['rate<0.001'],
    'http_req_failed{lenh:nop}': ['rate<0.001'],
    checks: ['rate>0.999'],
  },
};

const DAU = { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${ANON}` };
const may = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]);

/** Gọi có thử lại như máy học sinh thật (chờ tăng dần), để đo "lỗi sau khi đã thử lại". */
function goi(url, than, lenh, lanThu = 4) {
  let r;
  for (let i = 0; i < lanThu; i++) {
    r = http.post(url, JSON.stringify(than), { headers: DAU, tags: { lenh } });
    if (r.status < 500 && r.status !== 0) return r;
    sleep(Math.min(60, 2 ** i * 2) + Math.random() * 5);
  }
  return r;
}

export function setup() {
  const r = http.post(`${BASE}/functions/v1/vao-phong`, JSON.stringify({ buoc: 'ds', ma_phong: MA_PHONG }), { headers: DAU });
  check(r, { 'có danh sách tên': (x) => x.status === 200 });
  return { hs: r.json('hoc_sinh').map((h) => h.id) };
}

export default function (data) {
  const hocSinh = data.hs[(__VU - 1) % data.hs.length];
  sleep(Math.random() * GIAY_VAO);

  // 1. Vào phòng (danh sách tên từ bộ nhớ đệm + vào thi)
  goi(`${BASE}/functions/v1/vao-phong`, { buoc: 'ds', ma_phong: MA_PHONG }, 'vao');
  const vao = goi(`${BASE}/functions/v1/vao-phong`, { buoc: 'vao', ma_phong: MA_PHONG, hoc_sinh: hocSinh, ma_ca_nhan: MA_CA_NHAN, may: may() }, 'vao');
  if (!check(vao, { 'vào được phòng': (x) => x.status === 200 })) return;
  const ve = vao.json('ve');
  let rev = vao.json('rev');

  // 2. Tải đề từ kho tệp (CDN) và chọn các câu trắc nghiệm để trả lời
  const de = http.get(vao.json('de_url'), { tags: { lenh: 'de' } });
  check(de, { 'tải được đề': (x) => x.status === 200 });
  const cau = de.json('nhom').flatMap((n) => n.cau).filter((c) => c.type === 'trac-nghiem');
  const daTraLoi = new Set();

  // 3. Lưu bài mỗi 20 giây trong suốt giờ làm
  const het = Date.now() + PHUT_LAM * 60000;
  while (Date.now() < het) {
    sleep(20);
    const c = cau[Math.floor(Math.random() * cau.length)];
    rev++;
    const r = goi(`${BASE}/rest/v1/rpc/luu_bai`, {
      p_ve: ve, p_rev: rev, p_doi: { [c.id]: { type: c.type, v: c.v, a: { chon: c.pub.phuong_an[0].goc } } }, p_su_viec: [],
    }, 'luu');
    goiLuu.add(1);
    if (check(r, { 'lưu được': (x) => x.status === 200 })) daTraLoi.add(c.id);
  }

  // 4. Nộp, rải ngẫu nhiên trong GIAY_NOP giây
  sleep(Math.random() * GIAY_NOP);
  const nop = goi(`${BASE}/rest/v1/rpc/nop_bai`, { p_ve: ve, p_rev: rev + 1, p_doi: {} }, 'nop');
  check(nop, { 'nộp được, có biên nhận': (x) => x.status === 200 && !!x.json('bien_nhan') });
  cauDaGui.add(daTraLoi.size);
}
