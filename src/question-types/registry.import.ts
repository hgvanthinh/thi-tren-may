// Sổ đăng ký phần import: trang giáo viên dùng để chuyển câu từ nguồn ngoài (GVĐM...). Không nhập server.ts.
import type { DangCauNhap } from './_contract/types';
import { nhap as tracNghiem } from './trac-nghiem/import';
import { nhap as dungSai } from './dung-sai/import';
import { nhap as traLoiNgan } from './tra-loi-ngan/import';
import { nhap as tuLuan } from './tu-luan/import';

/** Câu từ Word thử lần lượt theo thứ tự này: tự luận đứng đầu để nhận câu ở phần Tự luận/Thực hành trước các dạng khác. */
export const dangCauNhap: readonly DangCauNhap[] = [tuLuan, tracNghiem, dungSai, traLoiNgan];
