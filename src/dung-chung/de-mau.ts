// Đề mẫu dữ liệu giả: giao diện giáo viên tạo đề bằng một nút; test và quét gói dùng làm mốc.
// Không đáp án nào ở đây được phép xuất hiện trong gói JS của học sinh (scripts/quet-goi.mjs).
export const DE_MAU = {
  ten: 'Đề mẫu – Kiểm tra giữa kì I – Tiếng Anh 8',
  noi_dung: {
    nhom: [
      {
        ngu_lieu: null,
        cau: [
          { id: 'q1', type: 'trac-nghiem', v: 1, diem: 1, de: 'My brother is keen ___ playing football.', phuong_an: ['on', 'in', 'at', 'of'], dung: 0 },
          { id: 'q2', type: 'trac-nghiem', v: 1, diem: 1, de: 'She ___ to the countryside every summer.', phuong_an: ['go', 'goes', 'going', 'gone'], dung: 1 },
          { id: 'q3', type: 'trac-nghiem', v: 1, diem: 1, de: 'Life in the countryside is ___ than life in the city.', phuong_an: ['peaceful', 'more peaceful', 'most peaceful', 'the most peaceful'], dung: 1 },
          { id: 'q4', type: 'trac-nghiem', v: 1, diem: 1, de: 'Teenagers often feel ___ when they have too much homework.', phuong_an: ['stress', 'stressed', 'stressful', 'stressing'], dung: 1 },
        ],
      },
      {
        ngu_lieu: {
          loai: 'passage',
          text: 'Mai lives in a small village. Every morning she rides her bike to school with her friends. After school, she helps her parents herd the buffaloes. She thinks village life is quiet but sometimes boring.',
        },
        cau: [
          {
            id: 'q5', type: 'dung-sai', v: 1, diem: 2,
            de: 'Read the passage. Is each statement true or false?',
            y: ['Mai lives in a big city.', 'She goes to school by bike.', 'She helps her parents after school.', 'She thinks village life is always exciting.'],
            dung: [false, true, true, false],
          },
        ],
      },
      {
        ngu_lieu: null,
        cau: [
          { id: 'q6', type: 'tra-loi-ngan', v: 1, diem: 2, de: 'Write the correct form of the word in brackets: The people in my village are very ___. (FRIEND)', dap_an: ['friendly'] },
          { id: 'q7', type: 'tra-loi-ngan', v: 1, diem: 2, de: 'Complete the sentence with ONE word: I prefer reading books ___ watching TV.', dap_an: ['to'] },
        ],
      },
    ],
  },
};

/** Chuỗi chỉ có trong đề mẫu (đề + đoạn đọc): gói JS học sinh không được chứa. */
export const MOC_QUET_GOI = ['keen ___ playing', 'herd the buffaloes', 'prefer reading books'];
