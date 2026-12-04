// Lỗi nghiệp vụ: chỉ mang mã ngắn (core/utils/loi.ts dịch ra tiếng Việt) và vài số liệu cho phép lộ ra.
// Không bao giờ trả lỗi gốc, đường dẫn hay dữ liệu học sinh về trình duyệt.
export class LoiNghiepVu extends Error {
  constructor(public ma: string, public them: Record<string, unknown> = {}) {
    super(ma);
  }
}
