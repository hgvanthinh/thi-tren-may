// Sổ đăng ký phần soạn câu: trang soạn đề của giáo viên dùng. Không nhập server.ts.
import type { BatKyDangCauSoan } from './_contract/types';
import { soan as tracNghiem } from './trac-nghiem/soan';
import { soan as dungSai } from './dung-sai/soan';
import { soan as traLoiNgan } from './tra-loi-ngan/soan';
import { soan as tuLuan } from './tu-luan/soan';

export const dangCauSoan: readonly BatKyDangCauSoan[] = [tracNghiem, dungSai, traLoiNgan, tuLuan];

export const layDangCauSoan = (id: string): BatKyDangCauSoan | undefined => dangCauSoan.find((d) => d.id === id);
