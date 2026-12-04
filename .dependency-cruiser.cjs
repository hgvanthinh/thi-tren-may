// Luật chặn (ARCHITECTURE 5.4 + 10b). Sai thì `npm run lint` hỏng.
const MA_MAY_CHU = [
  '^src/question-types/[^/]+/server\\.ts$',
  '^src/question-types/registry\\.server\\.ts$',
  '^src/features/(cham-diem|de-thi)/',
];

/** Thư viện nặng và kết nối Firebase: chỉ trang giáo viên dùng. */
const CHI_GIAO_VIEN = ['(^|/)node_modules/(firebase|@firebase|@mui|@emotion)/', '^src/core/services/firebase\\.ts$'];

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'front-end-khong-nhap-ma-may-chu',
      comment: 'Mã chạy trên trình duyệt (giáo viên lẫn học sinh) không được nhập mã chấm/tách đáp án. Cloud Functions (functions/src) thì được.',
      severity: 'error',
      from: {
        path: '^src/',
        pathNot: [
          '^src/features/(cham-diem|de-thi)/',
          '^src/question-types/(registry\\.server\\.ts|[^/]+/server\\.ts)$',
          '\\.test\\.tsx?$',
        ],
      },
      to: { path: MA_MAY_CHU },
    },
    {
      name: 'hoc-sinh-khong-firebase-mui',
      comment: 'Trang học sinh gọi hàm bằng fetch thuần (core/services/goiHamHocSinh.ts), không kéo Firebase SDK hay MUI.',
      severity: 'error',
      from: { path: '^src/(main-hoc-sinh\\.tsx|pages/hoc-sinh/)' },
      to: { path: CHI_GIAO_VIEN, reachable: true },
    },
    {
      name: 'loi-khong-nhap-dang-cau-cu-the',
      comment: 'Module lõi và trang chỉ đi qua sổ đăng ký, không nhập thẳng một dạng câu.',
      severity: 'error',
      from: { path: '^src/(features|pages|stimuli|core)/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^src/question-types/(?!_contract/|registry\\.)[^/]+/' },
    },
    {
      name: 'module-chi-qua-index',
      comment: 'Từ feature khác chỉ được nhập index.ts của feature.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: { path: '^src/features/([^/]+)/(?!index\\.ts$)', pathNot: '^src/features/$1/' },
    },
    {
      name: 'ngoai-module-chi-qua-index',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/features/' },
      to: { path: '^src/features/[^/]+/(?!index\\.ts$)' },
    },
    {
      name: 'trang-chi-qua-index',
      comment: 'Trang này không nhập sâu vào trang khác.',
      severity: 'error',
      from: { path: '^src/pages/(giao-vien|hoc-sinh)/([^/]+)/' },
      to: { path: '^src/pages/(giao-vien|hoc-sinh)/([^/]+)/(?!index\\.tsx?$)', pathNot: '^src/pages/$1/$2/' },
    },
    {
      name: 'hai-trang-tach-nhau',
      comment: 'Trang giáo viên và trang học sinh không nhập lẫn nhau (hai gói riêng).',
      severity: 'error',
      from: { path: '^src/pages/(giao-vien|hoc-sinh)/' },
      to: { path: '^src/pages/(giao-vien|hoc-sinh)/', pathNot: '^src/pages/$1/' },
    },
    { name: 'khong-vong-tron', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '\\.d\\.ts$' },
  },
};
