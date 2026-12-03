// Luật chặn (ARCHITECTURE 5.4 + 10b). Sai thì `npm run lint` hỏng.
const MA_MAY_CHU = [
  '^src/question-types/[^/]+/server\\.ts$',
  '^src/question-types/registry\\.server\\.ts$',
  '^src/modules/(cham-diem|de-thi)/',
];

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'front-end-khong-nhap-ma-may-chu',
      comment: 'Mã chạy trên trình duyệt (giáo viên lẫn học sinh) không được nhập mã chấm/tách đáp án.',
      severity: 'error',
      from: {
        path: '^src/',
        pathNot: [
          '^src/may-chu\\.ts$',
          '^src/modules/(cham-diem|de-thi)/',
          '^src/question-types/(registry\\.server\\.ts|[^/]+/server\\.ts)$',
          '\\.test\\.tsx?$',
        ],
      },
      to: { path: MA_MAY_CHU },
    },
    {
      name: 'loi-khong-nhap-dang-cau-cu-the',
      comment: 'Module lõi và trang chỉ đi qua sổ đăng ký, không nhập thẳng một dạng câu.',
      severity: 'error',
      from: { path: '^src/(modules|app|stimuli|dung-chung)/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^src/question-types/(?!_contract/|registry\\.)[^/]+/' },
    },
    {
      name: 'module-chi-qua-index',
      comment: 'Từ module khác chỉ được nhập index.ts của module.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/([^/]+)/(?!index\\.ts$)', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'ngoai-module-chi-qua-index',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/modules/' },
      to: { path: '^src/modules/[^/]+/(?!index\\.ts$)' },
    },
    {
      name: 'trang-chi-qua-index',
      comment: 'Trang này không nhập sâu vào trang khác.',
      severity: 'error',
      from: { path: '^src/app/(giao-vien|hoc-sinh)/([^/]+)/' },
      to: { path: '^src/app/(giao-vien|hoc-sinh)/([^/]+)/(?!index\\.tsx?$)', pathNot: '^src/app/$1/$2/' },
    },
    { name: 'khong-vong-tron', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '\\.d\\.ts$' },
  },
};
