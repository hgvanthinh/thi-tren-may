// Sổ đăng ký phần import: trang giáo viên dùng để chuyển câu từ nguồn ngoài (GVĐM...). Không nhập server.ts.
import type { DangCauNhap } from './_contract/types';
import { nhap as tracNghiem } from './trac-nghiem/import';
import { nhap as dungSai } from './dung-sai/import';
import { nhap as traLoiNgan } from './tra-loi-ngan/import';

export const dangCauNhap: readonly DangCauNhap[] = [tracNghiem, dungSai, traLoiNgan];
