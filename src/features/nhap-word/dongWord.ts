// Khuôn một dòng đọc từ file Word, dùng chung cho docDocx (document.xml) và docHtml (khối HTML nhúng).
export const DAU_NOI = 1; // gạch chân, màu chữ, tô nền: dấu hiệu đánh dấu đáp án
export const DAU_DAM = 2; // in đậm

export interface DongWord {
  text: string;
  /** Mỗi ký tự một mã: bit DAU_NOI, DAU_DAM. */
  dau: number[];
  /** Dòng của bảng (các ô cách nhau bằng \t). */
  bang: boolean;
  /** Có hình, công thức MathType hay khung chữ mà ta không đọc được (công thức Equation thì đọc được, nằm trong text dạng MathML). */
  hinh: boolean;
}
