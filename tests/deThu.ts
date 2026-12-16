// Đề thử cho test, đủ 3 dạng câu (7 câu, 10 điểm). Không vào app; đề mẫu của giáo viên ở src/core/constants/deMau.ts.
export const DE_THU = {
  ten: 'Đề thử – Kiểm tra giữa kì I – Tiếng Anh 8',
  noi_dung: {
    tieuDe: { truong: 'Trường THCS Mẫu', kyThi: 'Đề kiểm tra giữa kì I', mon: 'Môn: Tiếng Anh lớp 8', thoiGian: 'Thời gian làm bài: 45 phút', maDe: '' },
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
